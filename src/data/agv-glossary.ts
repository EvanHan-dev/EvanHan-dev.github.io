export const agvGlossary = {
 agv:{label:'AGV',name:'Automated Guided Vehicle',definition:'정해진 운행 조건과 작업 명령에 따라 물류 이송을 수행하는 무인 운반차.',context:'본 프로젝트에서는 기존 관제 시스템의 미션 구성과 현장 운행 검증을 담당했습니다.'},
 hacs:{label:'H-ACS',name:'AGV 운행 관제 시스템',definition:'AGV의 작업, 경로, 상태, 트래픽과 공정 연계 조건을 관리하는 상위 시스템.',context:'고객사가 정의한 시나리오를 H-ACS 운행 설정과 로직으로 구현했습니다.'},
 pio:{label:'PIO',name:'입출력 신호 인터페이스',definition:'설비와 AGV 사이에 요청, 준비, 완료 등 작업 관련 상태를 교환하는 신호 연계 방식.',context:'고객사 및 PLC 담당자와 반복 협의하여 H-ACS에서 사용하는 PIO 흐름을 구성했습니다.'},
 plc:{label:'PLC',name:'Programmable Logic Controller',definition:'센서 및 장비의 입출력 신호와 제어 로직을 처리하는 산업용 제어기.',context:'공정과 AGV의 연계 신호를 확인하고 관제 미션의 실행 조건을 협의했습니다.'},
 mqtt:{label:'MQTT',name:'Message Queuing Telemetry Transport',definition:'발행(Publish)과 구독(Subscribe)을 통해 메시지를 교환하는 경량 프로토콜.',context:'명령·상태 메시지 연계에 사용되며, 메시지 중계 프로그램을 검토·구현한 경험이 있습니다.'},
 broker:{label:'MQTT Broker',name:'MQTT 메시지 중개 서버',definition:'발행자로부터 메시지를 받아 해당 토픽을 구독한 클라이언트에게 전달하는 서버.',context:'프로젝트의 관제 및 AGV 연계에서 메시지 전달을 중개하는 역할입니다.'},
 topic:{label:'Topic',name:'메시지 분류 경로',definition:'MQTT 메시지의 발행·구독 대상을 구분하는 문자열 경로.',context:'Sleep/Wake-up 연계 이상 분석에서 메시지 형식 및 구독 처리 흐름을 검토했습니다.'},
 tcp:{label:'TCP',name:'Transmission Control Protocol',definition:'연결 기반으로 순서와 신뢰성을 보장하는 바이트 스트림 전송 프로토콜. MQTT는 일반적으로 TCP 위에서 동작합니다.',context:'일반 통신 기술 설명입니다. 특정 현장 구간의 TCP 직접 연계 방식은 공개하거나 단정하지 않습니다.'},
 udp:{label:'UDP',name:'User Datagram Protocol',definition:'연결 설정 없이 데이터그램을 전송하는 프로토콜로, 전달·순서를 자체 보장하지 않습니다.',context:'결과 보고서의 AGVAgent와 AGV PLC 사이 통신 방식으로 명시되어 있습니다. 세부 구현은 팀 개발 영역입니다.'},
 km:{label:'KM-1000',name:'무선 통신 장치',definition:'프로젝트에서 무선 네트워크 연결에 사용된 통신 장치의 모델명.',context:'무선 통신 설정 적용 및 연결 상태 검증에 사용했습니다. 실제 장치 설정값은 공개하지 않습니다.'},
 p5g:{label:'P-5G',name:'Private 5G',definition:'특정 사업장 등의 제한된 영역에서 운용하는 전용 5G 네트워크.',context:'AGV와 관제 환경을 연결하는 무선 네트워크 옵션으로 사용했습니다.'},
 wifi:{label:'Wi-Fi 6',name:'IEEE 802.11ax 기반 무선 LAN',definition:'무선 LAN을 통해 장치가 네트워크에 접속하도록 하는 기술.',context:'P-5G와 함께 프로젝트의 무선 연결 환경에 포함됩니다. 동시 사용이나 전환 정책은 공개하지 않습니다.'},
 adam:{label:'ADAM',name:'원격 입출력(I/O) 모듈',definition:'외부 장치와 디지털 또는 아날로그 입출력 신호를 연계하는 모듈 계열.',context:'보고서에는 AGV Wake-up 동작 검증에 사용한 장치로 명시됩니다. Sleep은 관련 동작 흐름으로 설명하며 직접 출력 방식은 단정하지 않습니다.'},
 wake:{label:'Wake-up / Sleep',name:'장비 기동 및 절전 상태 전환',definition:'장비를 작업 가능한 상태로 복귀시키거나 저전력·대기 상태로 전환하는 동작.',context:'Wake-up 검증과 Sleep/Wake-up 메시지 연계 이상 분석 경험을 설명하는 용어입니다.'},
 ct:{label:'Cycle Time (CT)',name:'작업 주기 시간',definition:'정의한 한 작업 사이클의 시작부터 완료까지 소요되는 시간.',context:'고객사 요구사항을 유지하면서 CT 단축을 위한 H-ACS 운행 로직 수정에 상당한 비중으로 참여했습니다.'},
 mission:{label:'Mission',name:'운행 작업 단위',definition:'이동, 진입, 작업, 진출 등 관제 시스템이 AGV에 할당하는 작업 단위.',context:'고객사가 정의한 시나리오를 H-ACS 미션과 실행 조건으로 구현했습니다.'},
 interlock:{label:'Interlock',name:'동작 허용·제한 조건',definition:'정해진 조건을 만족하지 않으면 다음 작업의 실행을 제한하는 연계 조건.',context:'공정과 운행 조건을 협의하고 동작을 검증했습니다. 안전 회로나 실제 안전 제어 로직의 설계와는 구분됩니다.'},
 olt:{label:'OLT',name:'현장 적용 전 연계 시험 단계',definition:'본 프로젝트에서 양산 현장 적용에 앞서 통신 및 운행 시험을 수행한 단계.',context:'보고서의 시험 및 수행 일정에 포함됩니다. 약어의 공식 풀네임은 자료에서 확인되지 않아 명시하지 않습니다.'},
 agent:{label:'AGVAgent',name:'AGV 명령·상태 연계 프로그램',definition:'관제 시스템의 운행 명령을 AGV PLC로 연계하고 AGV 상태를 상위 시스템에 반환하는 프로그램.',context:'기존 모듈의 운용과 연계 구조를 이해하고 개선 의견을 공유했습니다. 모듈 전체 개발은 팀 담당 영역입니다.'},
 zone:{label:'Zone',name:'공유 구역',definition:'여러 이동 장비의 동시 진입이나 작업을 관리하는 논리적 구역.',context:'운행 조건과 구역 점유 상태를 확인하는 과정에 해당합니다.'},
 traffic:{label:'Traffic Manager',name:'운행 트래픽 관리',definition:'여러 이동 장비의 경로 및 구역 사용을 조정하는 관제 기능.',context:'보고서에 포함된 H-ACS 기능이며, 기능 자체의 신규 개발을 개인 성과로 주장하지 않습니다.'}
} as const;
export type AgvTermKey = keyof typeof agvGlossary;
