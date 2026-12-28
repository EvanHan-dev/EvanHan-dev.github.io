export const resources = [
{slug:'docs',title:'Documentation',icon:'≡',description:'기술 문서와 레퍼런스'},
{slug:'learn',title:'Learning paths',icon:'▷',description:'기초부터 실무까지 단계별 학습'},
{slug:'tools',title:'Developer tools',icon:'</>',description:'데이터 변환과 통신 시뮬레이션'},
{slug:'architecture',title:'Architecture',icon:'[ ]',description:'시스템 설계 및 안정성'},
{slug:'projects',title:'Projects',icon:'{}',description:'독립 실습과 샘플 코드'},
{slug:'blog',title:'Engineering blog',icon:'✎',description:'기술 연구와 개발 기록'}
];
export const topics = [
{title:'C# & .NET',icon:'C#',description:'객체지향, 비동기 처리, WaitAsync와 취소'},
{title:'WPF & MVVM',icon:'UI',description:'UI 설계, 바인딩 및 스레드 관리'},
{title:'PLC Integration',icon:'IO',description:'PLC 통신 및 Handshake'},
{title:'Network & Protocols',icon:'TCP',description:'TCP/IP, MQTT, HSMS'},
{title:'System Architecture',icon:'[ ]',description:'계층형 설계와 장애 대응'},
{title:'Database & SQL',icon:'DB',description:'SQL, Dapper 및 Repository'}
];
export const articles = [
{title:'AI 코딩에 하네스를 활용해 수정부터 검증까지 연결하기',description:'작은 코드 과제에 지침·도구·테스트·검토를 연결하는 방법',href:'/blog/agent-harness-workflow/',tag:'AI'},
{title:'상태 머신의 허용 전이를 표로 검증하기',description:'C#으로 25개 조합과 중복·지연 이벤트의 경계를 확인',href:'/blog/state-transition-tests/',tag:'Architecture'},
{title:'C# 문자열 키 비교에서 OrdinalIgnoreCase를 선택하는 기준',description:'문화권별 변환과 Dictionary의 키 동일성 정책을 실행 검증',href:'/blog/string-key-comparison/',tag:'C#'},
{title:'LINQ 지연 실행과 ToList의 차이를 코드로 확인하기',description:'쿼리 열거 시점과 목록·참조 스냅샷을 실행 검증',href:'/blog/linq-deferred-execution/',tag:'C#'},
{title:'복합 인덱스의 열 순서를 실행 계획으로 비교하기',description:'SQLite로 탐색 조건·정렬·결과 동일성을 검증',href:'/blog/composite-index-order/',tag:'SQL'},
{title:'Task.WaitAsync 타임아웃이 작업을 중단하지 않는 이유',description:'C#의 대기 종료와 협력적 취소를 실행 예제로 구분',href:'/blog/task-waitasync-timeout/',tag:'C#'},
{title:'TCP 통신에서 메시지 경계 처리하기',description:'길이 헤더와 분할 읽기, EOF를 실제 코드로 검증',href:'/blog/tcp-message-framing/',tag:'Network'},
{title:'API 재시도 시 중복 요청 방지하기',description:'HTTP Timeout 이후 Idempotency Key를 활용한 멱등성 설계',href:'/blog/retrying-without-duplicates/',tag:'Network'},
{title:'Designing for a connection that can fail',description:'TCP/IP 연결 장애에 대한 설계 질문',href:'/blog/designing-for-connection/',tag:'Network'},
{title:'Why separate the view from the work?',description:'WPF와 MVVM 소개',href:'/blog/wpf-mvvm/',tag:'WPF'},
{title:'From equipment signals to useful context',description:'PLC에서 MES까지의 데이터 흐름',href:'/blog/from-signals-to-context/',tag:'PLC'}
];
