---
title: "Database & SQL"
description: "SQL, 키와 트랜잭션, Repository 및 Dapper"
---
## 데이터베이스의 역할

관계형 데이터베이스는 구조화된 데이터를 테이블에 저장하고 SQL로 조회하거나 변경합니다. 업무 데이터의 일관성을 유지하기 위해 기본 키, 외래 키, 유니크 제약 조건 및 트랜잭션을 사용합니다.

| 개념 | 역할 |
|---|---|
| Primary Key | 행을 유일하게 식별 |
| Foreign Key | 테이블 간 참조 무결성 |
| Unique | 중복 데이터 제한 |
| Index | 특정 조회의 탐색 비용 감소 |
| Transaction | 여러 변경 작업의 일관된 처리 단위 |

인덱스는 모든 조회를 자동으로 빠르게 만들지 않습니다. 변경 비용과 저장 공간이 증가하므로 조회 패턴과 실행 계획을 기준으로 판단합니다.

## SQL의 기본 흐름

아래는 독립적인 학습용 장비 목록 스키마입니다. 실제 업무 데이터베이스와 무관합니다.

```sql
CREATE TABLE Devices (
    Id INT NOT NULL PRIMARY KEY,
    Name NVARCHAR(100) NOT NULL,
    Status NVARCHAR(30) NOT NULL
);

SELECT Id, Name, Status
FROM Devices
WHERE Status = @Status
ORDER BY Id;
```

파라미터를 사용하면 데이터와 SQL 명령을 분리할 수 있습니다. 테이블명이나 정렬 열처럼 식별자를 동적으로 선택해야 한다면 허용 목록을 이용합니다.

## 실무 예제: Dapper Repository

.NET 8, Microsoft.Data.SqlClient, Dapper, Microsoft.Extensions.Logging.Abstractions 기준의 SQL Server 예제입니다. 연결 문자열은 환경 설정 또는 비밀 저장소에서 주입합니다.

```csharp
using Dapper;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Logging;

public sealed record DeviceRow(int Id, string Name, string Status);

public interface IDeviceRepository
{
    Task<DeviceRow?> FindAsync(int id, CancellationToken token);
}

public sealed class DeviceRepository(
    string connectionString,
    ILogger<DeviceRepository> logger) : IDeviceRepository
{
    public async Task<DeviceRow?> FindAsync(
        int id, CancellationToken token)
    {
        try
        {
            await using var connection =
                new SqlConnection(connectionString);
            await connection.OpenAsync(token);

            var command = new CommandDefinition(
                "SELECT Id, Name, Status FROM Devices WHERE Id = @Id",
                new { Id = id },
                commandTimeout: 5,
                cancellationToken: token);

            return await connection
                .QuerySingleOrDefaultAsync<DeviceRow>(command);
        }
        catch (SqlException ex)
        {
            logger.LogWarning(
                "Device lookup failed. Id={DeviceId}, SqlError={SqlError}",
                id, ex.Number);
            throw;
        }
    }
}
```

조회 결과가 없으면 null을 반환하지만, 연결 실패나 SQL 오류는 예외로 전달합니다. 오류를 빈 목록으로 바꾸면 데이터가 없는 상태와 DB 장애를 구분할 수 없습니다. 취소 역시 상위 호출자에게 전달합니다.

## 트랜잭션과 동시성

여러 테이블을 함께 변경하는 업무에서는 모든 변경이 성공하거나 전체가 취소되는 트랜잭션 경계를 설정합니다. 같은 연결과 트랜잭션을 각 명령에 명시적으로 전달합니다.

트랜잭션은 짧게 유지하고 사용자 입력이나 외부 네트워크 응답을 트랜잭션 안에서 기다리지 않습니다. 두 사용자가 동시에 같은 행을 수정할 수 있다면 버전 열 등 낙관적 동시성 제어를 고려합니다.

## 운영 데이터와 로그 데이터

운영 DB는 현재 업무 상태 및 기준정보를 관리하고, 로그 DB는 사건과 변화의 이력을 관리합니다. 로그는 보존 기간, 조회 패턴, 저장 용량과 개인 정보 보호를 기준으로 설계합니다. 무조건 모든 로그를 영구 보존할 필요는 없습니다.

| 장애 | 대응 |
|---|---|
| 연결 실패 | 연결 설정, 네트워크, 인증 확인 |
| 조회 지연 | 실행 계획, 인덱스, 잠금 확인 |
| 중복 등록 | 유니크 제약, 업무 키 확인 |
| 일부 저장 실패 | 트랜잭션 경계 검토 |
| DB와 메모리 불일치 | 저장 성공 여부와 상태 갱신 순서 검토 |

## 검증 및 연습 문제

테스트 DB에서 정상 조회, 결과 없음, 중복 키, 트랜잭션 롤백 및 동시 수정 상황을 검증합니다. 운영 DB와 테스트 DB를 분리하며 로그에 비밀번호, 연결 문자열 및 토큰을 남기지 않습니다.

연습: 장비 상태 변경과 상태 이력 INSERT를 반드시 함께 처리하려면 Repository와 Service 사이의 트랜잭션 책임을 어떻게 나누는 것이 좋을까요?

## 관련 문서

- [System Architecture](/portal/docs/architecture/)
- [C# 비동기 프로그래밍](/portal/docs/csharp/)
- [WPF & MVVM](/portal/docs/wpf/)

## 데이터베이스 설계를 단계별로 학습하기

[복합 인덱스의 열 순서를 실행 계획으로 비교하기](/blog/composite-index-order/)에서 조회 조건·정렬에 따른 설계 판단을 읽고, [Index 실행 실습](/portal/docs/database-index/#sqlite로-열-순서-비교하기)에서 세 구성의 결과를 재현할 수 있습니다.

- [SQL JOIN — 데이터의 관계 이해](/portal/docs/database-join/) — INNER, LEFT, RIGHT, FULL OUTER JOIN
- [정규화 — 중복과 변경의 관계](/portal/docs/database-normalization/) — 키, 함수 종속, 참조 무결성
- [Index — 조회 속도와 변경 비용](/portal/docs/database-index/) — 복합 인덱스 및 실행 계획
- [Transaction — 하나의 업무 처리](/portal/docs/database-transaction/) — ACID, Commit, Rollback
- [Dapper — C#과 DB 연결](/portal/docs/database-dapper/) — 매개변수, 매핑, 연결 수명
- [Repository — 데이터 접근 책임](/portal/docs/database-repository/) — 조회 계약 및 테스트 구현
- [Logging & History — 장애를 이해하는 기록](/portal/docs/database-logging/) — 업무 이력, 진단 로그 및 보존 정책
- [동시성 제어 — 동시에 변경되는 데이터](/portal/docs/database-concurrency/) — rowversion, 충돌, 격리 수준

[SQL JOIN Explorer](/portal/tools/#join)에서 가상 데이터의 조인 결과를 직접 비교할 수 있습니다.
