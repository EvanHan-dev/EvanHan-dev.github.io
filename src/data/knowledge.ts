import { topics, articles } from './portal';
const slugs = ['csharp','wpf','plc','network','architecture','database'];
const tags = ['C#','WPF','PLC','Network','Architecture','SQL'];
export const coreGuides = topics.map((t,i)=>({...t,tag:tags[i],href:'/portal/docs/'+slugs[i]+'/'}));
export const csharpGuides = [
  {
    "title": "객체지향 — 책임을 나누는 이유",
    "description": "클래스의 책임, 캡슐화, 변경 범위와 객체 조합",
    "icon": "C#",
    "tag": "C#",
    "href": "/portal/docs/csharp-oop/"
  },
  {
    "title": "Interface — 구현을 교체할 수 있는 구조",
    "description": "장비·API 교체, 생성자 주입, 가상 구현 테스트",
    "icon": "C#",
    "tag": "C#",
    "href": "/portal/docs/csharp-interface/"
  },
  {
    "title": "Generics — 타입에 맞는 공통 구조",
    "description": "타입 안전성, 결과 모델 및 타입 제약",
    "icon": "C#",
    "tag": "C#",
    "href": "/portal/docs/csharp-generics/"
  },
  {
    "title": "Delegate — 동작을 전달하는 방법",
    "description": "Action, Func, Predicate와 로그 필터링",
    "icon": "C#",
    "tag": "C#",
    "href": "/portal/docs/csharp-delegate/"
  },
  {
    "title": "Event — 상태 변화 전달",
    "description": "이벤트 구독, 수명 관리 및 UI 스레드",
    "icon": "C#",
    "tag": "C#",
    "href": "/portal/docs/csharp-event/"
  },
  {
    "title": "컬렉션과 LINQ — 데이터 조회",
    "description": "List, Dictionary, LINQ, 지연 실행 및 스냅샷",
    "icon": "C#",
    "tag": "C#",
    "href": "/portal/docs/csharp-linq/"
  }
];
export const designGuides = [
  {
    "title": "SOLID — 변경의 영향 범위를 줄이는 설계",
    "description": "다섯 가지 원칙, 책임 분리 및 변경 범위",
    "icon": "SOLID",
    "tag": "Architecture",
    "href": "/portal/docs/design-solid/"
  },
  {
    "title": "디자인 패턴 — 문제에 맞는 구조",
    "description": "Adapter, Strategy, Factory, Observer, State",
    "icon": "[ ]",
    "tag": "Architecture",
    "href": "/portal/docs/design-patterns/"
  },
  {
    "title": "Dependency Injection — 객체 생성과 사용 분리",
    "description": "생성자 주입, DI 컨테이너와 객체 수명 관리",
    "icon": "DI",
    "tag": "Architecture",
    "href": "/portal/docs/design-di/"
  },
  {
    "title": "멀티스레드 — 공유 상태와 실행 흐름",
    "description": "lock, SemaphoreSlim, 스냅샷, UI 스레드",
    "icon": "C#",
    "tag": "C#",
    "href": "/portal/docs/csharp-concurrency/"
  },
  {
    "title": "상태 머신 — 작업 흐름을 명확하게",
    "description": "상태, 이벤트, 전이 및 검증",
    "icon": "FSM",
    "tag": "Architecture",
    "href": "/portal/docs/design-state-machine/"
  }
];
export const networkGuides = [
  {
    "title": "OSI 7 Layer — 통신 장애의 범위를 좁히기",
    "description": "계층별 역할, IP, 포트 및 응용 메시지",
    "icon": "OSI",
    "tag": "Network",
    "href": "/portal/docs/network-osi/"
  },
  {
    "title": "TCP/IP — 연결이 정상이라는 의미",
    "description": "연결 수립, 메시지 경계 및 UDP 비교",
    "icon": "TCP",
    "tag": "Network",
    "href": "/portal/docs/network-tcp/"
  },
  {
    "title": "Socket Programming — 송수신 기능 분리",
    "description": "C# 로컬 Echo 서버와 Client, 프레임 송수신",
    "icon": "C#",
    "tag": "Network",
    "href": "/portal/docs/network-socket/"
  },
  {
    "title": "MQTT — 메시지의 발행과 구독",
    "description": "Broker, Topic, QoS, 세션 및 중복 처리",
    "icon": "MQTT",
    "tag": "Network",
    "href": "/portal/docs/network-mqtt/"
  },
  {
    "title": "REST API — 요청과 응답의 책임",
    "description": "HTTP 메서드, 상태 코드, JSON 및 API 서비스",
    "icon": "API",
    "tag": "Network",
    "href": "/portal/docs/network-rest/"
  },
  {
    "title": "통신 장애 대응 — 연결 복구와 업무 복구",
    "description": "Heartbeat, Timeout, Backoff, 상태 동기화",
    "icon": "NET",
    "tag": "Network",
    "href": "/portal/docs/network-recovery/"
  }
];
export const databaseGuides = [
  {
    "title": "SQL JOIN — 데이터의 관계 이해",
    "description": "INNER, LEFT, RIGHT, FULL OUTER JOIN",
    "icon": "JOIN",
    "tag": "SQL",
    "href": "/portal/docs/database-join/"
  },
  {
    "title": "정규화 — 중복과 변경의 관계",
    "description": "키, 함수 종속, 참조 무결성",
    "icon": "DB",
    "tag": "SQL",
    "href": "/portal/docs/database-normalization/"
  },
  {
    "title": "Index — 조회 속도와 변경 비용",
    "description": "복합 인덱스 및 실행 계획",
    "icon": "IDX",
    "tag": "SQL",
    "href": "/portal/docs/database-index/"
  },
  {
    "title": "Transaction — 하나의 업무 처리",
    "description": "ACID, Commit, Rollback",
    "icon": "TX",
    "tag": "SQL",
    "href": "/portal/docs/database-transaction/"
  },
  {
    "title": "Dapper — C#과 DB 연결",
    "description": "매개변수, 매핑, 연결 수명",
    "icon": "C#",
    "tag": "SQL",
    "href": "/portal/docs/database-dapper/"
  },
  {
    "title": "Repository — 데이터 접근 책임",
    "description": "조회 계약 및 테스트 구현",
    "icon": "[ ]",
    "tag": "SQL",
    "href": "/portal/docs/database-repository/"
  },
  {
    "title": "Logging & History — 장애를 이해하는 기록",
    "description": "업무 이력, 진단 로그 및 보존 정책",
    "icon": "LOG",
    "tag": "SQL",
    "href": "/portal/docs/database-logging/"
  },
  {
    "title": "동시성 제어 — 동시에 변경되는 데이터",
    "description": "rowversion, 충돌, 격리 수준",
    "icon": "DB",
    "tag": "SQL",
    "href": "/portal/docs/database-concurrency/"
  }
];
export const wpfGuides = [
  {
    "title": "XAML — 화면 구조와 동작 분리",
    "description": "레이아웃과 화면 구성",
    "icon": "WPF",
    "tag": "WPF",
    "href": "/portal/docs/wpf-xaml/"
  },
  {
    "title": "Data Binding — 값의 전달",
    "description": "DataContext, BindingMode, 변경 알림",
    "icon": "WPF",
    "tag": "WPF",
    "href": "/portal/docs/wpf-binding/"
  },
  {
    "title": "MVVM — 화면과 업무 책임",
    "description": "ViewModel, Service, 의존성 주입",
    "icon": "WPF",
    "tag": "WPF",
    "href": "/portal/docs/wpf-mvvm/"
  },
  {
    "title": "Command — 실행 조건 관리",
    "description": "ICommand, 비동기 명령과 취소",
    "icon": "WPF",
    "tag": "WPF",
    "href": "/portal/docs/wpf-command/"
  },
  {
    "title": "ObservableCollection — 화면 목록 갱신",
    "description": "변경 알림, 스냅샷 및 대량 갱신",
    "icon": "WPF",
    "tag": "WPF",
    "href": "/portal/docs/wpf-collections/"
  },
  {
    "title": "Messenger — 화면 사이의 메시지",
    "description": "WeakReferenceMessenger와 구독 수명",
    "icon": "WPF",
    "tag": "WPF",
    "href": "/portal/docs/wpf-messenger/"
  },
  {
    "title": "Dispatcher — UI 스레드 경계",
    "description": "작업 스레드, 순서 및 갱신 빈도",
    "icon": "WPF",
    "tag": "WPF",
    "href": "/portal/docs/wpf-dispatcher/"
  },
  {
    "title": "Resource & Style — 공통 UI 디자인",
    "description": "리소스 사전과 테마",
    "icon": "WPF",
    "tag": "WPF",
    "href": "/portal/docs/wpf-resources/"
  },
  {
    "title": "Custom Control — UI 재사용",
    "description": "UserControl, 의존성 속성 및 템플릿",
    "icon": "WPF",
    "tag": "WPF",
    "href": "/portal/docs/wpf-controls/"
  }
];
export const guides = [...coreGuides,...csharpGuides,...designGuides,...networkGuides,...databaseGuides,...wpfGuides];
export const tools = [
 {title:'HEX Converter',description:'64비트 DEC · HEX · BIN 변환',href:'/portal/tools/#hex',tag:'Data'},
 {title:'Bit & Word Analyzer',description:'16/32비트 Signed · Unsigned 분석',href:'/portal/tools/#word',tag:'PLC'},
 {title:'BBL Formatter',description:'Bank 2자리, Bay 3자리, Level 2자리',href:'/portal/tools/#bbl',tag:'PLC'},
 {title:'ASCII Converter',description:'ASCII와 HEX 바이트 변환',href:'/portal/tools/#ascii',tag:'Network'},
 {title:'PLC Handshake Simulator',description:'신호 상태 전이와 타임아웃 학습',href:'/portal/tools/#pio',tag:'PLC'},
 {title:'SQL JOIN Explorer',description:'가상 데이터로 조인 유형, NULL, 중복 결과를 확인하는 실습',href:'/portal/tools/#join',tag:'SQL'},
 {title:'Binding Explorer',description:'원본과 화면의 값, 바인딩 방향 및 변경 알림 실습',href:'/portal/tools/#binding',tag:'WPF'}
];
export const learningPaths = [
 {level:'01 / BEGINNER',title:'Software fundamentals',description:'객체의 책임, 타입, 데이터 처리, 이벤트와 비동기 프로그래밍을 단계별로 학습합니다.',steps:[...csharpGuides,coreGuides[0],coreGuides[5]]},
 {level:'02 / INTERMEDIATE',title:'Desktop application development',description:'XAML, 바인딩, MVVM, 명령, 컬렉션, 메시징, UI 스레드와 재사용 가능한 UI를 학습합니다.',steps:[coreGuides[1],...wpfGuides,tools[6]]},
 {level:'03 / PRACTICAL',title:'Industrial communication',description:'PLC Handshake, TCP 스트림 및 장애 대응',steps:[guides[2],guides[3],tools[4]]},
 {level:'04 / ENGINEERING',title:'Software design & reliability',description:'변경에 대응하는 구조, 의존성, 동시 실행, 상태 전이와 운영 안정성을 학습합니다.',steps:designGuides},
 {level:'05 / NETWORK',title:'Network communication & integration',description:'통신 계층부터 소켓 구현, 메시지 연계, API와 장애 복구까지 단계별로 학습합니다.',steps:networkGuides},
 {level:'06 / DATA',title:'Database design & integration',description:'데이터 관계, 설계, 조회 성능, 트랜잭션과 C# 연동을 학습합니다.',steps:[...databaseGuides,tools[5]]}
];
export const layers = [
 {title:'UI Layer',description:'사용자 입력, 상태 표시 및 바인딩. 장비 통신은 직접 수행하지 않습니다.',href:guides[1].href,tag:'WPF'},
 {title:'Service Layer',description:'제어 정책, 상태 전이, 장애 처리 및 인터페이스 경계를 관리합니다.',href:guides[4].href,tag:'Architecture'},
 {title:'Device Layer',description:'장비 통신 및 프로토콜을 캡슐화하고 취소와 타임아웃을 처리합니다.',href:guides[3].href,tag:'Network'}
];
export const projects = [
 {title:'PLC Handshake Lab',description:'요청·응답·완료 상태를 추적하고 타임아웃을 재현하는 브라우저 실습',href:tools[4].href,tag:'PLC',status:'실습 사용 가능'},
 {title:'Word & Bit Lab',description:'16/32비트 워드에서 부호와 비트 마스크를 실험하는 브라우저 실습',href:tools[1].href,tag:'PLC',status:'실습 사용 가능'},
 {title:'WPF Monitoring Sample',description:'UI와 통신 서비스 분리를 연습하는 독립 예제 프로젝트. 현재 설계 가이드만 제공.',href:guides[1].href,tag:'WPF',status:'예제 프로젝트 기획'},
 {title:'TCP Client Sample',description:'프레이밍 및 연결 복구를 테스트하는 독립 예제 프로젝트. 현재 설계 가이드만 제공.',href:guides[3].href,tag:'Network',status:'예제 프로젝트 기획'}
];
export const blogEntries = articles.map((a,i)=>({...a,tag:['Network','WPF','PLC'][i]}));
export const searchEntries = [
 {title:'About the Developer — Jiwon Han',description:'한지원 · 설비 자동화 소프트웨어 개발, 로보틱스 교육, 개발 철학 및 프로젝트 경험',href:'/about/',tag:'Profile',type:'About'},
 {title:'AGV 현장 구축 및 양산 안정화',description:'AGV 운행 구성, PLC 연계, MQTT 장애 분석, 시운전 및 양산 대응 사례',href:'/portal/projects/agv-rollout/',tag:'PLC',type:'Projects'},
 ...guides.map(x=>({...x,type:'Docs'})),
 ...tools.map(x=>({...x,type:'Tools'})),
 ...blogEntries.map(x=>({...x,type:'Blog'})),
 ...learningPaths.map((x,i)=>({title:x.title,description:x.description,href:'/portal/learn/#path-'+i,tag:'Learning',type:'Learn'})),
 ...layers.map((x,i)=>({...x,href:'/portal/architecture/#layer-'+i,type:'Architecture'})),
 ...projects.map((x,i)=>({...x,href:'/portal/projects/#project-'+i,type:'Projects'}))
];
