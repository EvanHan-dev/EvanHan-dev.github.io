---
title: "Index — 조회 속도와 변경 비용 사이의 선택"
description: "복합 키 순서와 정렬을 이해하고 SQLite 예제로 실행 계획과 결과 동일성을 확인합니다."
---
## 조회 패턴과 인덱스

개발 환경에서는 빠르게 조회되던 목록이 운영 환경에서 데이터가 증가하면서 느려질 수 있습니다. 단순히 인덱스를 많이 생성하기보다 어떤 조건으로 조회하는지, 정렬과 데이터 변경은 얼마나 발생하는지 함께 확인해야 한다고 생각합니다.

## 탐색 구조와 실행 계획

인덱스는 데이터베이스가 필요한 행을 탐색할 때 활용할 수 있는 별도의 구조입니다. SQL Server의 일반적인 행 저장소 인덱스는 B-tree 계열 구조를 사용합니다. 인덱스가 있어도 옵티마이저가 전체 스캔을 선택할 수 있습니다.

## 실무 적용: 장비별 최근 로그 조회

가상 로그 테이블 DeviceEvents(EventId, DeviceId, OccurredAt, EventType)를 기준으로 살펴보겠습니다.

```sql
SELECT TOP (100) EventId, OccurredAt, EventType
FROM DeviceEvents
WHERE DeviceId = @DeviceId
ORDER BY OccurredAt DESC, EventId DESC;
```

```sql
CREATE INDEX IX_DeviceEvents_Device_Time
ON DeviceEvents (DeviceId, OccurredAt DESC, EventId DESC)
INCLUDE (EventType);
```

장비 ID로 먼저 범위를 좁히고, 시간과 이벤트 ID를 기준으로 정렬하는 패턴을 고려한 예제입니다. INCLUDE는 조회에 필요한 비키 열을 인덱스에 포함시키는 SQL Server 기능입니다. 이 인덱스가 항상 최적이라는 의미는 아닙니다.

## SQLite로 열 순서 비교하기

Python 3.12 표준 라이브러리 sqlite3를 사용하는 [독립 실행 소스](/examples/composite_index.py)입니다. 인덱스 열 순서만 바꾸어 같은 SQL의 계획과 결과를 확인합니다. 매 구성마다 새 메모리 DB를 만들며 외부 DB나 기존 파일은 변경하지 않습니다.

### 데이터와 조회 조건

가상 테이블 `jobs(id INTEGER PRIMARY KEY, status TEXT, created_at INTEGER, title TEXT)`에 6,000행을 생성합니다. 실제 소스에서는 status·created_at·title에 NOT NULL을 적용합니다. id가 10의 배수이면 ready, 나머지는 done이며 created_at은 id와 같은 실험용 정수입니다. 실제 작성 날짜나 운영 데이터가 아닙니다.

```sql
SELECT id, created_at FROM jobs
WHERE status = ? AND created_at >= ?
ORDER BY created_at, id LIMIT ?;
```

매개변수는 `("ready", 4500, 20)`입니다. 비교 구성은 다음과 같습니다. 각 구성의 데이터를 넣고 인덱스를 설정한 뒤 ANALYZE를 실행합니다.

| 구성 | jobs의 보조 인덱스 |
|---|---|
| none | 없음 |
| status_time | (status, created_at) |
| time_status | (created_at, status) |

조회 값은 바인딩 매개변수로 전달하고, DDL은 소스의 고정된 구성 목록에서만 선택합니다. 외부 문자열을 인덱스 이름이나 DDL로 이어 붙이지 않습니다.

### 실행하기

파일만 내려받았다면 `python composite_index.py`로 실행합니다. 저장소에서는 다음 명령을 사용합니다.

```sh
python public/examples/composite_index.py
python -m unittest discover -s examples/composite-index -v
```

소스의 핵심은 같은 매개변수로 계획과 실제 SELECT를 각각 수행하는 부분입니다. `db`는 구성과 데이터를 준비한 연결이며 결과를 반환한 뒤 연결을 닫습니다.

```python
parameters = (status, cutoff, limit)
plan = [row[3] for row in db.execute("EXPLAIN QUERY PLAN " + QUERY, parameters)]
rows = db.execute(QUERY, parameters).fetchall()
```

### 관찰한 계획

Python 3.12.10 / SQLite 3.49.1에서 다음 진단 문자열을 확인했습니다.

```text
none
  SCAN jobs
  USE TEMP B-TREE FOR ORDER BY

status_time
  SEARCH jobs USING COVERING INDEX idx_status_time (status=? AND created_at>?)

time_status
  SEARCH jobs USING COVERING INDEX idx_time_status (created_at>?)
  USE TEMP B-TREE FOR LAST TERM OF ORDER BY
```

status_time에서는 동등 조건과 시간 범위가 탐색 요약에 함께 나타났습니다. time_status에서는 시간 범위가 표시되고 정렬의 남은 부분에 임시 B-tree가 사용되었습니다. 이는 해당 데이터·쿼리·통계·버전에서 관찰한 결과이며, 모든 데이터베이스에서 같은 계획을 보장하지는 않습니다.

계획 문자열은 `created_at>?`로 표시되지만 실제 실행 SQL은 `>=`입니다. 결과 검증에서는 경계 행 (4500, 4500)을 포함해 (4690, 4690)까지 같은 20행이 순서대로 반환되는지 확인합니다. 진단 요약을 보고 SQL 조건을 반대로 해석하지 않습니다.

이 예제의 id는 SQLite의 INTEGER PRIMARY KEY이며 rowid와 연결됩니다. 이번 조회는 id와 created_at만 반환하여 두 인덱스에서 COVERING INDEX가 표시되었습니다. 반환 열을 추가하면 계획을 다시 확인합니다. [SQLite Query Planner](https://www.sqlite.org/queryplanner.html)의 복합 인덱스·covering index·정렬 설명을 참고합니다.

### 자동 검증과 진단 출력의 구분

테스트 7개가 통과했습니다. 세 구성의 동일한 정렬 결과와 행 수, 실제 인덱스 열 순서, 빈 결과, 경계 값과 LIMIT, status 바인딩, 잘못된 구성과 입력을 확인합니다. [테스트 소스](https://github.com/EvanHan-dev/EvanHan-dev.github.io/blob/main/examples/composite-index/test_index.py)는 실행 소스 파일을 직접 불러옵니다.

계획 문자열은 사람이 읽는 진단 출력으로 남깁니다. 테스트는 전체 문자열을 정답으로 고정하지 않으며 실행 프로그램의 분기 조건으로도 사용하지 않습니다. [EXPLAIN QUERY PLAN 문서](https://www.sqlite.org/eqp.html)는 릴리스에 따라 출력 형식이 바뀔 수 있음을 설명합니다.

이 실험은 실행 시간·논리적 읽기·디스크 I/O·동시 부하를 측정하지 않습니다. SEARCH는 일부 범위를 방문한다는 계획 정보이며 빠르다는 성능 보증이 아닙니다. SQLite 관찰로 앞선 SQL Server INCLUDE 예제의 실행 검증을 대신하지도 않습니다. SQL Server의 적용 기준은 [공식 인덱스 설계 가이드](https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-index-design-guide?view=sql-server-ver17)와 해당 환경의 실행 계획·측정 결과를 함께 검토합니다.

## 변경 비용과 유지보수

- INSERT, UPDATE, DELETE 시 인덱스도 관리해야 합니다.
- 인덱스가 추가되면 저장 공간이 늘어납니다.
- 복합 인덱스의 키 순서가 조회 조건과 맞지 않으면 활용도가 낮아질 수 있습니다.
- 열에 함수를 적용하거나 암시적 변환이 발생하면 효율적인 탐색이 어려워질 수 있습니다.

## 직접 확인해 볼 내용

테스트 DB에서 충분한 가상 로그를 생성한 후 인덱스 생성 전후의 실제 실행 계획과 논리적 읽기 수를 비교해 보겠습니다. SQL Server의 SET STATISTICS IO, TIME을 활용할 수 있습니다. 결과는 데이터 분포와 통계, 환경에 따라 다르므로 실제 수치를 측정하기 전에 성능 개선율을 단정하지 않습니다.

## 관련 학습

[복합 인덱스의 열 순서를 실행 계획으로 비교하기](/blog/composite-index-order/)에서 실험 선택과 해석을 정리했습니다. [Database 학습 경로](/portal/learn/#path-5)에서도 이 문서를 이어서 학습할 수 있습니다.

[SQL JOIN](/portal/docs/database-join/) · [Logging & History](/portal/docs/database-logging/) · [동시성 제어](/portal/docs/database-concurrency/)
