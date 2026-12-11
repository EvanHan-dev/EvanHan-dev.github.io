---
title: "Idempotency Key와 멱등성"
description: "키 범위와 원자적 저장을 이해하고 Python·SQLite 예제로 동시 요청, 롤백과 잠금을 검증합니다."
---
## 멱등성과 요청 식별

타임아웃은 호출자가 정해진 시간 안에 결과를 받지 못했다는 관찰입니다. 업무가 실행되지 않았다는 증거는 아닙니다. Idempotency Key는 재시도한 요청이 앞선 요청과 같은 업무 의도인지 식별하는 데 사용합니다.

업무 키와 시도별 추적 ID를 구분한 뒤, 가상의 작업 등록 기능을 Python과 SQLite로 구현하겠습니다. 핵심은 같은 키를 비교하는 조건문뿐 아니라 키 기록과 업무 데이터를 함께 저장하는 트랜잭션입니다.

## 선행 지식과 적용 환경

[REST API](/portal/docs/network-rest/), [트랜잭션](/portal/docs/database-transaction/), [동시성 제어](/portal/docs/database-concurrency/)를 먼저 읽으면 좋겠습니다. 실행 예제는 Python 3.12 이상과 표준 라이브러리 sqlite3를 사용하며 추가 패키지는 필요하지 않습니다. HTTP 엔드포인트 대신 DB 저장 함수를 직접 호출합니다.

대상은 하나의 관계형 DB에 작업과 요청 결과를 함께 저장하는 동기 등록 API입니다. 결제, 메시지 전송, 실제 설비 동작처럼 DB 밖의 효과는 뒤에서 별도로 다룹니다.

## 키의 범위와 요청 내용 비교

멱등성(Idempotency)은 같은 요청을 반복해도 의도된 효과가 한 번 요청했을 때와 같다는 성질입니다. HTTP의 의미와 자동 재시도 조건은 [RFC 9110 §9.2.2](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2)에서 확인할 수 있습니다. 응답의 동일성과 부작용의 동일성은 구분합니다.

| 식별 정보 | 역할 | 재시도할 때 |
|---|---|---|
| 업무 키 | 동일한 등록 의도를 식별 | 유지합니다 |
| 시도별 추적 ID | 한 번의 전송과 로그를 연결 | 새로 발급할 수 있습니다 |
| 요청 내용 | 같은 키의 잘못된 재사용을 판별 | 의미상 같아야 합니다 |
| 업무 결과 ID | 만들어진 작업을 조회 | 기존 결과를 사용합니다 |

키의 범위는 서버가 인증으로 확인한 사용자 또는 테넌트, 작업 종류, 키의 조합으로 정할 수 있습니다. 클라이언트가 보낸 테넌트 값만 신뢰하면 다른 사용자의 결과가 노출될 수 있습니다. 키는 인증 수단이 아니므로 재요청과 결과 조회에도 권한 검사가 필요합니다.

요청 내용 비교는 JSON 문자열의 공백이나 속성 순서를 그대로 비교하는 방식보다 검증을 마친 업무 필드를 정규화하는 방식이 적합합니다. 서버 기본값과 스키마 버전도 포함할지 정합니다. 해시를 저장한다면 정규화 규칙을 버전으로 관리하고 충돌 위험을 검토합니다. 민감한 원문을 로그에 남겨 비교하지 않습니다.

## 원자적 저장의 범위

가상 API의 계약을 다음처럼 정하겠습니다. 이는 예제 정책이며 모든 서비스의 표준 동작은 아닙니다.

- 새 키면 작업을 한 번 등록합니다.
- 같은 키·같은 내용이면 기존 작업 ID와 정해진 결과를 반환합니다.
- 같은 키·다른 내용이면 충돌로 처리합니다.
- 동시 요청의 대기 한도를 넘으면 결과를 확정하지 않고, 같은 키로 결과 확인을 이어가도록 안내합니다.

```text
RequestResults: (principal, operation, key) UNIQUE NOT NULL
                normalized_request, job_id, result
Jobs:           job_id PRIMARY KEY, validated_fields

인증·권한 확인 및 입력 검증
DB 트랜잭션 시작
  RequestResults에 키 확보 시도
  확보한 경우:
    Jobs에 작업 저장
    같은 RequestResults 행에 작업 ID와 결과 저장
    커밋
  이미 존재하는 경우:
    업무 저장을 실행하지 않음
    DB별 충돌 처리 후 커밋된 기존 기록을 읽음
    내용이 다르면 충돌, 같으면 기존 결과 반환
커밋이 확인된 경우에만 성공 결과 반환
```

동시에 같은 키를 확보하려는 요청은 DB의 유일 제약으로 경쟁을 해결합니다. 먼저 SELECT해서 없으면 INSERT하는 검사만으로는 두 요청이 동시에 통과할 수 있습니다. 예를 들어 PostgreSQL에서는 유일 제약이 열의 조합을 보호하며, NULL 처리에도 규칙이 있습니다. 그래서 예제 키 구성 요소는 NULL을 허용하지 않는다고 명시했습니다. [공식 제약 문서](https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-UNIQUE-CONSTRAINTS)를 확인합니다.

유일 제약 충돌 이후 계속 같은 트랜잭션에서 조회할 수 있는지는 DB와 사용한 구문에 따라 다릅니다. 트랜잭션이 오류 상태가 되는 구현이라면 롤백 후 새 읽기 트랜잭션을 사용합니다. 경쟁 요청이 아직 커밋하지 않았다면 무기한 기다리지 않고 잠금 대기 한도와 재조회 정책을 적용합니다. 임의의 DB 예외를 모두 중복 요청으로 처리하지 않습니다.

키와 작업, 결과를 같은 트랜잭션에 넣는 이유는 키만 저장된 상태나 작업만 저장된 상태가 영속화되지 않도록 하기 위해서입니다. 커밋 응답 자체가 유실되면 서버도 결과를 확신하지 못할 수 있습니다. 새 키로 업무를 재실행하기 전에 기존 키의 커밋 여부를 조회해야 합니다.

## SQLite로 구현하기

[전체 Python 소스](/examples/idempotency_sqlite.py)를 `idempotency_sqlite.py`로 저장합니다. `initialize()`는 작업 테이블과 등록 요청 전용 테이블을 만듭니다. 요청 테이블의 기본 키는 `(principal, request_key)`이며, 작업 종류는 이 테이블을 사용하는 `register_job()`의 등록 기능으로 한정합니다. 여러 API에서 같은 테이블을 공유하려면 작업 종류도 키 범위에 포함해야 합니다.

핵심 코드는 다음과 같습니다. `db`는 `isolation_level=None, timeout=2`로 연 연결입니다. 자동으로 시작되는 Python 레거시 트랜잭션 대신 SQL로 시작과 종료를 명시하고, 같은 연결에서 두 INSERT를 실행합니다.

```python
db.execute("BEGIN IMMEDIATE")
previous = db.execute(
    "SELECT request_json, job_id FROM create_job_requests "
    "WHERE principal = ? AND request_key = ?",
    (principal, request_key),
).fetchone()
if previous is not None:
    if previous[0] != payload:
        raise KeyConflict("Key reused with different input")
    job_id = previous[1]
else:
    job_id = str(uuid4())
    db.execute("INSERT INTO jobs VALUES (?, ?)", (job_id, title))
    db.execute(
        "INSERT INTO create_job_requests VALUES (?, ?, ?, ?)",
        (principal, request_key, payload, job_id),
    )
db.execute("COMMIT")
```

SQLite의 `BEGIN IMMEDIATE`는 조회 전에 쓰기 트랜잭션을 시작합니다. 따라서 다른 쓰기 연결은 이 트랜잭션이 끝날 때까지 기다리거나 잠금 오류를 받습니다. 조회 후 INSERT하는 위 순서는 이 잠금 조건 아래에서 사용하며, 잠금 없는 일반적인 SELECT 후 INSERT 패턴으로 옮기면 안 됩니다. [SQLite 트랜잭션 문서](https://www.sqlite.org/lang_transaction.html)의 동작을 기준으로 합니다.

전체 소스는 실패 시 활성 트랜잭션을 롤백하고 예외를 전달합니다. `BaseException`을 잡는 목적은 중단 예외에도 정리 코드를 실행한 뒤 다시 던지기 위한 것입니다. 호출자는 `KeyConflict`, 입력 검증 오류, SQLite 오류를 구분합니다. 일반 `IntegrityError`를 모두 중복 요청으로 간주하거나 `INSERT OR REPLACE`로 기존 기록을 덮어쓰지 않습니다. [SQLite 충돌 처리](https://www.sqlite.org/lang_conflict.html)에서 REPLACE의 삭제 동작을 확인할 수 있습니다.

요청 값은 SQL 매개변수로 전달합니다. `principal`은 인증된 서버 컨텍스트에서 얻는 값을 전제로 하며, 샘플 함수가 인증 기능을 제공하지는 않습니다. 요청 비교에는 제목 필드의 JSON 표현을 저장합니다. 이 예제에서는 공백이 다른 제목을 다른 입력으로 취급합니다. 다중 필드나 기본값이 있는 API에는 별도의 정규화 규칙이 필요합니다.

다음 코드를 소스 파일과 같은 폴더의 `demo.py`로 저장하고 `python demo.py`로 실행합니다. 임시 디렉터리를 사용하므로 기존 DB를 변경하지 않습니다.

```python
from pathlib import Path
from tempfile import TemporaryDirectory
from idempotency_sqlite import initialize, register_job

with TemporaryDirectory() as folder:
    db = Path(folder) / "jobs.db"
    initialize(db)
    first = register_job(db, "demo-user", "key-1", "Example job")
    second = register_job(db, "demo-user", "key-1", "Example job")
    print(first == second)  # True
```

## 애플리케이션의 취소와 결과 확인

UI Layer는 전송 중, 결과 확인 중, 완료, 확인 필요 상태를 표시하고 업무 키를 유지합니다. Service Layer는 같은 업무의 재시도 정책, 전체 시간 한도와 결과 조회를 결정합니다. 데이터 접근 계층은 트랜잭션과 유일 제약 충돌을 처리합니다.

C# 클라이언트로 구현한다면 API 서비스를 인터페이스로 분리하고 DI로 전달합니다. UI에서 취소한 사실이 서버의 커밋까지 되돌렸다는 뜻은 아닙니다. 비동기 취소와 타임아웃은 [C# & .NET](/portal/docs/csharp/)을 참고하고, 재진입 시 같은 업무 키로 결과를 확인하는 동작을 따로 설계합니다. 앱 재시작 후에도 복구해야 한다면 키를 요청 전에 내구성 있게 보관할 필요가 있습니다.

장비 명령으로 확장한다면 Device Layer가 명령 식별자와 장비 상태 조회를 캡슐화합니다. 상대 장비에 중복 제거 계약이 없으면 서버 DB의 키만으로 물리 동작을 한 번으로 제한할 수 없습니다.

## 자주 발생하는 문제와 예외·로그 설계

| 문제 | 검토할 해결 방향 |
|---|---|
| 재시도마다 새 키 생성 | 같은 업무 의도에 대한 키를 보존합니다 |
| 같은 키에 다른 입력 | 조용히 덮어쓰지 않고 충돌을 표시합니다 |
| 다중 서버에서 중복 등록 | 프로세스 메모리의 집합 대신 공유 DB의 제약을 사용합니다 |
| 잠금 대기와 서버 과부하 | 요청·대기·전체 재시도의 한도와 Backoff를 둡니다 |
| 결과 기록은 있는데 접근 권한 변경 | 현재 권한으로 재검사하고 결과 노출을 제한합니다 |
| 내부 오류가 발생한 요청 | 롤백 여부와 커밋 여부 불확실을 구분합니다 |

로그에는 시도별 추적 ID, 작업 종류, 새 처리·기존 결과·내용 충돌의 판정, 소요 시간과 오류 분류를 남깁니다. 업무 키는 정책에 따라 마스킹하거나 별도 상관 ID로 바꿉니다. 인증 토큰, 개인정보가 포함된 요청 본문, 전체 응답은 기본 기록 대상에서 제외합니다. UI 취소는 정상 제어 흐름으로 구분하고, 결과 확인 실패는 운영자가 추적할 수 있도록 기록합니다.

## 보존 기간과 외부 시스템의 한계

키 기록을 삭제한 뒤 늦게 도착한 재요청은 새 업무로 실행될 수 있습니다. 보존 기간은 최대 재시도 기간, 오프라인 보관 기간, 업무 결과의 수명과 함께 정합니다. 기간이 지난 요청을 자동 재처리할지, 장기 보존 업무 ID로 확인할지 계약에 포함합니다. 오래된 결과 재생 시 응답 형식의 버전 호환성도 검토합니다.

외부 API마다 계약은 다릅니다. 예를 들어 [Stripe API v1의 공식 멱등성 문서](https://docs.stripe.com/api/idempotent_requests)는 실행이 시작된 요청 결과와 오류 응답의 재사용, 매개변수 비교, 키 삭제 후 재사용 규칙을 설명합니다. 이 정책을 다른 API나 Stripe API v2에 그대로 적용하지 않고 해당 버전의 문서를 확인해야 합니다.

DB 커밋과 외부 메시지 송신을 하나의 로컬 트랜잭션으로 묶을 수는 없습니다. Outbox로 발행할 사실을 업무와 함께 저장하더라도 발행 재시도에서 메시지가 중복될 수 있어 수신 측 중복 제거를 함께 검토합니다. 이 문서는 분산된 모든 효과의 exactly-once 실행을 보장하는 구현이 아닙니다.

## 테스트와 검증 방법

저장소에서 다음 명령으로 [예제 테스트](https://github.com/EvanHan-dev/EvanHan-dev.github.io/blob/main/examples/idempotency-sqlite/test_idempotency.py)를 실행합니다. 각 테스트는 임시 파일 DB를 만들고 종료 후 정리합니다.

```sh
python -m unittest discover -s examples/idempotency-sqlite -v
```

Python 3.12.10 / SQLite 3.49.1에서 다음 8개 테스트가 통과했습니다. CI에서도 Python 3.12로 같은 테스트를 실행합니다.

| 실행한 조건 | 확인한 결과 |
|---|---|
| 커밋 후 반환값을 버리고 같은 키로 재호출 | 작업 1개, 재호출 결과 ID 동일 |
| 같은 키에 다른 제목 전달 | KeyConflict, 기존 작업 유지 |
| 서로 다른 사용자 범위의 같은 키 | 작업 2개, 서로 다른 ID |
| 같은 제목에 서로 다른 키 | 작업 2개 |
| 두 스레드가 독립 연결로 같은 키 등록 | 작업 1개, 두 결과 ID 동일 |
| 키 기록 INSERT에 트리거로 오류 주입 | 작업과 키 모두 0개, 트리거 제거 후 정상 등록 |
| 다른 연결이 쓰기 잠금을 보유 | SQLITE_BUSY, 작업과 키 모두 0개 |
| 빈 값·공백·길이 초과·잘못된 타입 | 입력 거절, 저장 0개 |

응답 유실은 반환값 폐기로 모사한 결과이며 HTTP 연결을 실제로 끊은 실험은 아닙니다. 아래 항목은 추가 검증 계획입니다.

| 조건 | 확인할 결과 |
|---|---|
| 커밋 전 프로세스 종료 | 키와 업무 모두 롤백, 재요청으로 1개 생성 |
| 실제 HTTP 응답 연결 종료 | 같은 키로 기존 작업 확인, 중복 0개 |
| 커밋 결과 확인 중 DB 단절 | 결과 불확실 유지, 새 키로 자동 실행하지 않음 |
| 잠금 대기 한도·취소 | 자원 해제, 서버 처리 완료 여부 별도 확인 |
| 보존 기간 이후 늦은 요청 | 정한 만료 계약대로 처리 |

이 샘플에는 HTTP 인증·응답 코드, 로그 저장, 키 만료 정책과 자동 재시도가 없습니다. SQLite의 단일 쓰기 트랜잭션은 학습 범위를 단순하게 만들지만 대량 병렬 쓰기 처리량의 근거가 되지는 않습니다. 대상 DB를 바꾸면 유일 제약 충돌과 잠금·격리 동작부터 다시 검증해야 합니다.

구현 시 Python의 트랜잭션 제어와 연결 수명은 [sqlite3 공식 문서](https://docs.python.org/3.12/library/sqlite3.html#transaction-control)를 함께 확인합니다. 커넥션의 컨텍스트 관리와 연결 종료는 구분되므로 전체 예제는 `closing()`으로 연결을 닫습니다.

## 관련 학습과 기술 기록

- Blog: [API 재시도 시 중복 요청 방지하기](/blog/retrying-without-duplicates/) — 설계 선택과 SQLite 검증 결과
- Docs: [REST API](/portal/docs/network-rest/) → [통신 장애 대응](/portal/docs/network-recovery/) → 이 문서
- Docs: [트랜잭션](/portal/docs/database-transaction/) · [동시성 제어](/portal/docs/database-concurrency/) · [상태 머신](/portal/docs/design-state-machine/)
- Learn: [Network communication & integration](/portal/learn/#path-4)
