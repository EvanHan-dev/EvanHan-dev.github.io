---
title: "Dapper — C#에서 데이터베이스와 연결하기"
description: "매개변수, 모델 매핑, 연결 수명과 조회 실패를 구분하는 방법을 학습합니다."
---
## 이 내용을 공부하는 이유

SQL을 작성할 수 있어도 C#에서 조회 결과를 모델로 변환하고 연결을 관리하는 과정은 별도로 필요합니다. 반복되는 데이터 접근 코드를 줄이면서도 어떤 SQL이 실행되는지 직접 이해할 수 있는 방법으로 Dapper를 살펴보겠습니다.

## 무엇을 배울 수 있을까?

| 기능 | 사용 목적 |
|---|---|
| QueryAsync | 여러 행을 모델 목록으로 조회 |
| QuerySingleOrDefaultAsync | 최대 한 행을 기대하는 조회 |
| ExecuteAsync | INSERT, UPDATE, DELETE 등의 실행 결과 확인 |
| CommandDefinition | 매개변수, 트랜잭션, 취소와 제한 시간 전달 |

Dapper는 SQL과 객체 간 매핑을 지원하지만 테이블 설계나 동시성 문제를 대신 해결하지는 않습니다.

## 실무 적용: 장비 목록 조회

.NET 8과 Dapper, Microsoft.Data.SqlClient, Microsoft.Extensions.Logging.Abstractions를 사용하는 독립 예제입니다. SQL Server의 가상 Devices 테이블을 대상으로 합니다.

```csharp
using Dapper;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Logging;

public sealed record DeviceRow(int Id, string Name, string Status);

public sealed class DeviceQueries(
    string connectionString, ILogger<DeviceQueries> logger)
{
    public async Task<IReadOnlyList<DeviceRow>> FindByStatusAsync(
        string status, CancellationToken token)
    {
        const string sql = """
            SELECT Id, Name, Status
            FROM Devices
            WHERE Status = @Status
            ORDER BY Id;
            """;

        try
        {
            await using var connection =
                new SqlConnection(connectionString);
            await connection.OpenAsync(token);
            var command = new CommandDefinition(sql,
                new { Status = status },
                commandTimeout: 5, cancellationToken: token);

            var rows = await connection.QueryAsync<DeviceRow>(command);
            return rows.ToArray();
        }
        catch (SqlException ex)
        {
            logger.LogWarning(
                "Device query failed. SqlError={Error}", ex.Number);
            throw;
        }
    }
}
```

입력 값을 SQL 문자열에 직접 이어 붙이지 않고 매개변수로 전달합니다. 테이블명이나 정렬 열과 같은 식별자는 일반 값 매개변수로 대체할 수 없으므로 허용 목록을 사용해야 합니다.

연결은 작업마다 열고 해제하되, 공급자의 연결 풀을 활용합니다. 여러 변경을 하나의 트랜잭션에서 처리해야 한다면 연결과 트랜잭션 수명을 업무 단위에서 관리합니다.

## 직접 확인해 볼 내용

테스트 DB에서 조회 결과가 없는 경우와 SQL 오류, 취소를 각각 확인해 보겠습니다. 조회 결과가 없을 때는 빈 목록, DB 장애는 예외로 구분하는 것이 화면과 장애 분석에 어떤 도움이 되는지 비교합니다.

## 관련 학습

[Repository Pattern](/portal/docs/database-repository/) · [Transaction](/portal/docs/database-transaction/) · [Interface](/portal/docs/csharp-interface/)
