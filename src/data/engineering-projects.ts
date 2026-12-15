// Public summaries only. Private repositories, production configurations,
// internal operational sequences and raw verification artifacts are not published.
export const engineeringProjects = [
  {
    slug: 'plc-simulator',
    title: '공용 PLC 시뮬레이터',
    subtitle: 'PLC Simulator & Virtual Test Environment',
    category: 'Automation Engineering',
    tag: 'PLC',
    status: '1차 개발 완료 · 격리 시험판',
    description: '설정 기반 가상 시험 환경에서 PLC 통신과 상태 변화를 확인하고, 반복 검증을 지원하는 개발 도구.',
    stack: ['C#', '.NET 8', 'React', 'Three.js', 'HTTP / WebSocket', 'Python'],
    intro: '실물 장비를 사용하기 어려운 개발 환경에서도 제어 프로그램의 통신과 상태 처리를 검증할 수 있도록 공용 PLC 시뮬레이터를 개발했습니다. 프로젝트마다 시험 프로그램을 새로 만드는 대신 설정을 바꾸어 가상 시험 환경을 구성하는 것을 목표로 했습니다.',
    features: [
      ['설정 기반 시험 환경', '프로젝트 선택과 설정 등록을 공통화하고, 파일 형식과 필수 항목, 중복 및 유효 범위를 검사합니다.'],
      ['가상 통신 및 시뮬레이션', '가상 PLC 메모리와 상태 계산 엔진을 통해 시험용 프로그램의 요청과 상태 변화를 확인합니다.'],
      ['웹 기반 관측', 'React 기반 화면에서 가상 장면과 상태 정보를 관측하고 통신 및 이벤트 기록을 확인합니다.'],
      ['회귀 시험 및 배포', '정상·오류 조건을 반복 검사하고 시험 패키지를 생성하여 별도의 로컬 환경에서 실행할 수 있도록 구성했습니다.']
    ],
    architecture: [
      ['Configuration', '시험 환경 설정 및 입력 검증'],
      ['Simulation Host', '가상 통신 인터페이스 및 상태 계산'],
      ['Observation', '웹 상태 전달 및 시각화'],
      ['Verification', '자동 시험과 배포 패키지 확인']
    ],
    decisions: [
      ['설정과 실행 엔진 분리', '새로운 시험 구성을 추가할 때 엔진 전체를 다시 작성하지 않도록 설정과 공통 실행 기능의 역할을 분리했습니다.'],
      ['제어와 관측 분리', '화면 표시를 위해 별도의 제어 요청을 만들지 않고 관측용 상태 공급 경로를 사용합니다.'],
      ['검증 가능한 시험 환경', '같은 입력과 설정을 기반으로 시험 결과를 확인하고 정상 동작뿐 아니라 입력 오류와 연결 이상을 검토합니다.']
    ],
    evidence: [
      ['Windows 전체 빌드 및 자동 검증', '통과 기록 확인', '2026.12.15'],
      ['웹 상태 데이터 검사', '137건 통과 기록', '2026.12.15'],
      ['가상 인터페이스 검사', '13건 통과 기록', '2026.12.15'],
      ['격리 패키지 실행', '압축 해제, 파일 무결성 및 로컬 반복 시험 확인', '2026.12.15']
    ],
    limits: '1차 격리 시험판의 개발 및 검증 기록입니다. 실제 설비 연동 종합 인수, 사용자 최종 수용, 장시간 연속 운전 및 실기 성능은 완료로 간주하지 않습니다. 실물 장비의 안전 검증을 대신하는 제품이 아닙니다.',
    related: [
      {title:'PLC Integration',href:'/portal/docs/plc/'},
      {title:'Network & Protocols',href:'/portal/docs/network/'},
      {title:'Software Architecture',href:'/portal/docs/architecture/'},
      {title:'통신 장애 대응',href:'/portal/docs/network-recovery/'}
    ],
    note: '공개 범위는 범용 시험 도구의 기능과 격리 검증 결과입니다. 실제 설비 모델, 배치, 동작, 주소, 연결 설정, 원본 자료와 화면은 공개하지 않습니다.'
  },
  {
    slug: 'ai-parallel-studio',
    title: 'AI Parallel Studio',
    subtitle: 'AI-assisted Parallel Software Development',
    category: 'AI Engineering',
    tag: 'AI',
    status: '1차 개발 완료 · 내부 시험판',
    description: '기존 C# 솔루션의 기능을 분리하고, AI 작업자의 변경 후보를 검토·검증하는 Windows 개발 도구.',
    stack: ['C#', '.NET 10', 'WPF', 'XAML', 'SQLite', 'Codex', 'Git'],
    intro: '하나의 기존 솔루션에서 독립적인 기능 변경을 병렬로 진행할 때, 작업 범위가 겹치거나 검토되지 않은 코드가 반영되는 문제를 줄이기 위해 AI 개발 작업실을 개발했습니다. 단순한 동시 호출보다 작업 분리, 승인, 변경 검토 및 검증 과정을 관리하는 데 중점을 두었습니다.',
    features: [
      ['기존 솔루션 분석과 작업 분리', '선택한 프로젝트의 소스와 참조 관계를 분석해 기능별 담당 범위와 선행 관계를 추천하고 사용자 승인을 받습니다.'],
      ['AI 작업 및 초안 검토', '승인된 작업을 실행하고 담당별 상태와 변경 후보를 표시합니다. 파일별 변경 전후를 비교할 수 있습니다.'],
      ['사본 기반 통합 검사', '원본을 유지한 별도 사본에 승인된 초안을 적용한 뒤 Release 빌드와 기존 테스트를 실행합니다. 기준 변경이나 검증 실패 시 반영을 보류합니다.'],
      ['상태 및 기록 관리', 'SQLite에 작업 상태와 승인 기록을 저장하며, 실행 상태와 검토 결과를 구분합니다.']
    ],
    architecture: [
      ['Workspace / WPF', '기능 요청, 작업 상태, 변경 비교와 승인'],
      ['Application', '작업 분배, 선행 관계 및 실행·검증 흐름'],
      ['Core', '작업 상태, 담당 범위, 승인 기준과 변경 검증'],
      ['Infrastructure', 'SQLite, AI 연결, 파일 사본 및 검사 실행']
    ],
    decisions: [
      ['작업 범위와 실행 승인 분리', '기능별 담당 영역과 기준을 확인하기 전에는 작업 실행을 허용하지 않습니다.'],
      ['원본과 변경 후보 분리', '작업 사본에서 변경을 수집하고 파일별 검토 및 통합 검사를 거쳐 원본 반영 여부를 판단합니다.'],
      ['검사 결과에 따른 반영', '빌드 실패나 테스트 기록 누락을 성공으로 해석하지 않습니다. 사본 기반 검사는 OS 수준의 보안 격리를 뜻하지 않습니다.']
    ],
    evidence: [
      ['Windows Release 빌드 및 C# 검사', '363개 통과 · 실패 0개', '2026.12.15'],
      ['실제 AI 기반 합성 솔루션 시험', '두 기능 병렬 변경 및 사본의 테스트 4개 통과', '2026.12.15'],
      ['Windows 시험판', '패키지 생성·검증 및 초안 비교 화면 확인 기록', '2026.12.15'],
      ['CI 산출물 업로드', '저장 용량 제한으로 실패 · 전체 CI 성공 아님', '2026.12.15']
    ],
    limits: '기존 솔루션 기능 단위 병렬 개발의 1차 시험판입니다. 앱 자체의 GitHub 인증·PR·승인 병합 전 과정, 사용자 최종 인수 및 OS 수준 격리는 별도 검증이 필요합니다. 실제 업무 규모의 생산성 향상이나 자동 배포 성공을 보장하지 않습니다.',
    related: [
      {title:'C# & .NET',href:'/portal/docs/csharp/'},
      {title:'WPF & MVVM',href:'/portal/docs/wpf/'},
      {title:'동시성 처리',href:'/portal/docs/csharp-concurrency/'},
      {title:'Dependency Injection',href:'/portal/docs/design-di/'}
    ],
    note: '독립 개발 도구의 구현 범위와 합성 소스 시험 결과를 정리했습니다. 비공개 코드, 프롬프트, 작업 데이터, 인증 정보 및 내부 저장소 링크는 공개하지 않습니다.'
  }
].map(project=>({...project,href:'/portal/projects/'+project.slug+'/'}));
