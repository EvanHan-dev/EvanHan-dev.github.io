---
title: "Idempotency Key와 멱등성"
description: "Idempotency Key의 범위, SQL Server·Dapper 구현과 Python·SQLite 중복 요청 검증"
---
## 멱등성(Idempotency)

멱등성은 동일한 요청을 여러 번 수행했을 때 의도된 효과가 한 번 수행했을 때와 같은 성질을 의미합니다. 응답 코드나 본문까지 반드시 동일해야 하는 것은 아닙니다.

HTTP에서는 GET, PUT, DELETE 등이 멱등성을 갖는 메서드로 정의됩니다. POST는 기본적으로 멱등성이 보장되지 않으므로 등록 API에서 안전한 재시도를 지원하려면 별도의 처리 계약이 필요합니다. 자세한 의미는 [RFC 9110 §9.2.2](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2)를 참고합니다.

## Idempotency Key

Idempotency Key는 하나의 업무 요청을 식별하기 위한 값입니다. 클라이언트는 새로운 업무를 요청할 때 키를 생성하고, 동일한 업무를 다시 요청할 때는 기존 키를 사용합니다.

```http
POST /jobs HTTP/1.1
Content-Type: application/json
Idempotency-Key: 7a3c6820-2359-4fb6-9403-c91c6e7a2631

{"quantity": 10}
```

위 헤더는 가상 등록 API에서 정한 계약입니다. 헤더를 전송하는 것만으로 중복 방지가 구현되는 것은 아닙니다.

| 구분 | 역할 |
|---|---|
| Idempotency Key | 동일한 업무 요청 식별 |
| Trace ID | 개별 통신 시도와 로그 추적 |
| Request Payload | 동일한 키의 요청 내용 비교 |
| Job ID | 서버가 생성한 작업의 식별자 |

서버는 인증으로 확인한 사용자 또는 테넌트, 작업 종류, 키를 조합해 식별 범위를 설정합니다. 요청에 포함된 사용자 ID만 신뢰하지 않으며, 기존 결과를 반환할 때도 현재 접근 권한을 확인합니다.

요청 내용을 비교할 때는 JSON 문자열 자체보다 검증된 업무 필드를 기준으로 비교하는 것이 좋습니다. 복잡한 입력을 해시로 관리할 경우 정규화 규칙, 스키마 버전, 충돌 위험을 고려합니다.

## 요청 처리 방식

가상 작업 등록 API에서는 다음 계약을 적용합니다.

| 요청 조건 | 서버 동작 |
|---|---|
| 새로운 키 | 작업 생성 및 결과 반환 |
| 동일한 키, 동일한 내용 | 기존 작업 ID 반환 |
| 동일한 키, 다른 내용 | 충돌 처리 (예: HTTP 409) |
| 결과 확인 불가 | 같은 키로 재조회 또는 재시도 |

키의 저장과 업무 등록을 별개로 커밋하면 중간 장애로 인해 기록의 불일치가 발생할 수 있습니다. 여러 테이블을 사용한다면 키, 작업, 결과를 동일한 트랜잭션에 포함합니다.

## SQL Server에서 중복 등록 방지하기

아래는 SQL Server와 .NET 8, Microsoft.Data.SqlClient, Dapper, Microsoft.Extensions.Logging.Abstractions를 사용하는 독립 예제입니다. 하나의 등록 API와 수량(Quantity)이라는 정수 입력만 다룹니다. 별도 테스트 DB에서 실행하며, SQL 및 C#의 실제 실행 검증은 아직 수행하지 않았습니다.

### 테이블 구성

이 예제에서는 작업 행 자체에 Idempotency Key와 원본 요청 수량을 저장합니다. 별도의 결과 테이블 없이 작업 ID를 반환하는 단순한 구조입니다.

```sql
CREATE TABLE dbo.DemoJobs
(
    JobId bigint IDENTITY(1,1) PRIMARY KEY,
    PrincipalId uniqueidentifier NOT NULL,
    RequestKey uniqueidentifier NOT NULL,
    Quantity int NOT NULL CHECK (Quantity > 0),
    CreatedAt datetime2(3) NOT NULL
        DEFAULT SYSUTCDATETIME(),

    CONSTRAINT UQ_DemoJobs_Request
        UNIQUE (PrincipalId, RequestKey)
);
GO
```

PrincipalId는 인증 및 권한 검사를 통과한 서버 측 식별자입니다. 이 테이블은 하나의 작업 등록 기능만을 대상으로 하므로 작업 종류를 별도 키로 관리하지 않습니다. 요청 수량은 최초 요청 비교용 값으로 유지하며, 작업 상태나 변경 가능한 수량은 별도 컬럼 또는 테이블에서 관리합니다.

### 트랜잭션과 동시 요청 처리

```sql
CREATE OR ALTER PROCEDURE dbo.RegisterDemoJob
    @PrincipalId uniqueidentifier,
    @RequestKey uniqueidentifier,
    @Quantity int
AS
BEGIN
    SET NOCOUNT ON;
    -- 별도의 최상위 호출로 실행합니다.
    IF @@TRANCOUNT <> 0
        RETURN 1;

    SET XACT_ABORT ON;

    IF @PrincipalId IS NULL OR @RequestKey IS NULL
       OR @Quantity IS NULL OR @Quantity <= 0
        THROW 50001, 'Invalid request.', 1;

    DECLARE @JobId bigint, @SavedQuantity int;
    DECLARE @Replayed bit = 0;

    BEGIN TRY
        BEGIN TRANSACTION;

        SELECT @JobId = JobId,
               @SavedQuantity = Quantity
        FROM dbo.DemoJobs WITH (UPDLOCK, HOLDLOCK)
        WHERE PrincipalId = @PrincipalId
          AND RequestKey = @RequestKey;

        IF @JobId IS NULL
        BEGIN
            INSERT INTO dbo.DemoJobs
                (PrincipalId, RequestKey, Quantity)
            VALUES
                (@PrincipalId, @RequestKey, @Quantity);

            SET @JobId = CONVERT(bigint, SCOPE_IDENTITY());
        END
        ELSE
        BEGIN
            IF @SavedQuantity <> @Quantity
                THROW 50002, 'Idempotency key conflict.', 1;

            SET @Replayed = 1;
        END;

        COMMIT TRANSACTION;

        SELECT @JobId AS JobId, @Replayed AS Replayed;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0
            ROLLBACK TRANSACTION;

        THROW;
    END CATCH;
END;
GO
```

일반 SELECT로 존재 여부를 확인한 뒤 INSERT하면 동시에 들어온 두 요청이 모두 미등록 상태를 관찰할 수 있습니다. 위 예제에서는 유일 제약과 UPDLOCK, HOLDLOCK을 함께 사용하여 조회와 등록을 트랜잭션 안에서 보호합니다. HOLDLOCK은 대상 테이블에 SERIALIZABLE 의미를 적용하고, UPDLOCK은 읽는 과정의 업데이트 잠금을 트랜잭션이 끝날 때까지 유지합니다.

인덱스와 실행 계획에 따라 잠금 범위와 경합이 달라질 수 있으므로 실제 DB에서 동시성 테스트가 필요합니다. 데드락, 명령 타임아웃, 커밋 결과 유실은 여전히 발생할 수 있으며 모든 DB 예외를 중복 요청으로 처리하면 안 됩니다.

참고: [SQL Server Table Hints](https://learn.microsoft.com/en-us/sql/t-sql/queries/hints-transact-sql-table?view=sql-server-ver17) · [트랜잭션 잠금 가이드](https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-transaction-locking-and-row-versioning-guide?view=sql-server-ver17) · [TRY...CATCH](https://learn.microsoft.com/en-us/sql/t-sql/language-elements/try-catch-transact-sql?view=sql-server-ver17)

## C#과 Dapper 연동

Repository는 인증된 사용자 ID와 동일한 업무 키를 전달받아 저장 프로시저를 실행합니다. 새 키 생성과 재시도 여부는 호출하는 Service에서 관리합니다.

```csharp
using System;
using System.Data;
using System.Threading;
using System.Threading.Tasks;
using Dapper;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Logging;

public sealed class JobResult
{
    public long JobId { get; set; }
    public bool Replayed { get; set; }
}

public interface IJobRepository
{
    Task<JobResult> RegisterAsync(
        Guid principalId, Guid requestKey,
        int quantity, CancellationToken token);
}

public sealed class JobRepository(
    string connectionString,
    ILogger<JobRepository> logger) : IJobRepository
{
    public async Task<JobResult> RegisterAsync(
        Guid principalId, Guid requestKey,
        int quantity, CancellationToken token)
    {
        if (principalId == Guid.Empty ||
            requestKey == Guid.Empty || quantity <= 0)
            throw new ArgumentException("Invalid job request.");

        try
        {
            await using var connection =
                new SqlConnection(connectionString);
            await connection.OpenAsync(token);

            var command = new CommandDefinition(
                "dbo.RegisterDemoJob",
                new
                {
                    PrincipalId = principalId,
                    RequestKey = requestKey,
                    Quantity = quantity
                },
                commandType: CommandType.StoredProcedure,
                commandTimeout: 10,
                cancellationToken: token);

            var result = await connection
                .QuerySingleAsync<JobResult>(command);

            logger.LogInformation(
                "Job registered. JobId={JobId}, Replayed={Replayed}",
                result.JobId, result.Replayed);

            return result;
        }
        catch (SqlException ex) when (ex.Number == 50002)
        {
            logger.LogWarning("Idempotency key conflict.");
            throw;
        }
        catch (OperationCanceledException)
            when (token.IsCancellationRequested)
        {
            logger.LogDebug("Job request canceled.");
            throw;
        }
        catch (SqlException ex)
        {
            logger.LogError(
                "Job request error. SqlError={SqlError}", ex.Number);
            throw;
        }
    }
}
```

API의 상위 계층에서 오류 번호 50002를 HTTP 409 등 정해진 충돌 응답으로 변환할 수 있습니다. 타임아웃이나 취소는 커밋 실패를 증명하지 않으므로, 결과가 불확실하면 기존 키를 보존하고 같은 업무의 결과 확인을 이어갑니다. 위 Repository는 명령을 자동으로 재실행하지 않습니다. 프로시저는 외부 트랜잭션이 없는 연결에서 호출하는 계약이며, 외부 트랜잭션이 있으면 결과 행 없이 반환하므로 QuerySingleAsync는 실패합니다.

### 계층별 역할

```text
View / ViewModel
    ↓ 입력, 처리 상태 표시
Client Service
    ↓ 동일 업무의 Key 보존 및 재시도 정책
API Service
    ↓ 인증, 권한, 입력 검증
Repository
    ↓ 저장 프로시저 호출
SQL Server
    └─ 유일 제약 + 트랜잭션
```

앱 재시작 이후에도 업무를 복구해야 한다면 최초 요청 전에 키와 입력을 내구성 있는 저장소에 기록해야 합니다. UI에서 취소했더라도 서버의 처리가 이미 완료됐을 수 있으므로 화면에서는 실패와 결과 확인 중인 상태를 구분합니다.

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


### SQLite 실행 결과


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

응답 유실은 반환값 폐기로 모사한 결과이며 HTTP 연결을 실제로 끊은 실험은 아닙니다.

이 SQLite 샘플에는 HTTP 인증·응답 코드, 로그 저장, 키 만료 정책과 자동 재시도가 없습니다. 실제 HTTP 연결 종료, 프로세스 강제 종료, 전원 장애는 미검증입니다. SQLite 실험 결과는 위 SQL Server 프로시저나 C# 예제의 실행 검증을 의미하지 않습니다.

Python 트랜잭션 제어와 연결 수명은 [sqlite3 공식 문서](https://docs.python.org/3.12/library/sqlite3.html#transaction-control)를 함께 확인합니다. 전체 소스는 `closing()`으로 연결을 닫습니다. 단일 쓰기 트랜잭션으로 검증한 결과를 다중 서버의 처리량이나 다른 DB 엔진의 동시성 보장으로 확대하지 않습니다.

## 키 보존 기간과 외부 시스템

키 기록을 삭제한 뒤 늦게 도착한 동일 요청은 새로운 업무로 처리될 수 있습니다. 최대 재시도 기간과 오프라인 복구 정책을 고려해 보존 기간을 정해야 합니다. 위 단일 테이블 예제는 원본 업무 행과 키를 유지하는 동안만 중복을 방지합니다.

외부 API의 키 처리 정책은 서비스마다 다릅니다. 예를 들어 [Stripe API v1](https://docs.stripe.com/api/idempotent_requests)은 요청 결과의 재사용, 매개변수 비교 및 키 보존에 관한 별도의 계약을 제공합니다.

장비 명령이나 외부 메시지 송신은 로컬 DB 트랜잭션에 포함되지 않습니다. Transactional Outbox로 발행할 내용을 업무와 함께 기록할 수 있지만, 메시지 재전송에 대비한 수신 측 중복 제거는 별도로 필요합니다.

## 검증 방법

같은 테스트 사용자와 키를 사용해 프로시저를 두 번 호출합니다.

```sql
DECLARE @User uniqueidentifier = NEWID();
DECLARE @Key uniqueidentifier = NEWID();

EXEC dbo.RegisterDemoJob @User, @Key, 10;
EXEC dbo.RegisterDemoJob @User, @Key, 10;

SELECT COUNT(*) AS JobCount
FROM dbo.DemoJobs
WHERE PrincipalId = @User AND RequestKey = @Key;

-- 예상: JobId는 동일, Replayed는 0 → 1, JobCount = 1
-- 다음 호출은 오류 50002를 발생시켜야 합니다.
EXEC dbo.RegisterDemoJob @User, @Key, 20;
```

실제 검증에서는 DB 연결 두 개 이상을 사용하여 동일 키의 동시 요청도 확인합니다.

| 테스트 조건 | 예상 결과 |
|---|---|
| 동일 키·동일 입력 순차 요청 | 작업 1건, 동일 Job ID |
| 동일 키·동일 입력 동시 요청 | 작업 1건 또는 제한 시간 내 재확인 |
| 동일 키·다른 입력 | 충돌, 기존 작업 변경 없음 |
| 다른 사용자·동일 키 | 인증 범위별 분리 |
| 커밋 전 장애 | 롤백 후 재요청으로 등록 가능 |
| 커밋 후 응답 유실 | 기존 작업 ID 반환 |
| 취소·DB 단절 | 결과 불확실 상태 유지, 기존 키로 확인 |

위 표와 SQL 주석은 예상 결과이며 실제 수행한 테스트 결과가 아닙니다. 운영에서는 DB의 행 수, 요청별 추적 ID, 오류 번호, 소요 시간을 함께 확인하고 인증 토큰이나 민감한 요청 원문은 로그에 남기지 않습니다.

## 관련 기술

- Blog: [API 재시도 시 중복 요청 방지하기](/blog/retrying-without-duplicates/)
- [REST API](/portal/docs/network-rest/) · [통신 장애 대응](/portal/docs/network-recovery/)
- [Transaction](/portal/docs/database-transaction/) · [동시성 제어](/portal/docs/database-concurrency/) · [Dapper](/portal/docs/database-dapper/)
- [Network communication & integration](/portal/learn/#path-4)
