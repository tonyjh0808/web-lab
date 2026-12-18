# Web Lab

**[작품 모음 열기 ↗](https://tonyjh0808.github.io/web-lab/)**

브라우저에서 자동차를 학습시키고, 용의자에게 질문하고, 우리 동네의 기온을 살펴볼 수 있는 웹 작품 세 편입니다. 아래 작품 제목을 누르면 바로 실행됩니다.

| 작품 | 체험하기 | 소스 및 설명 |
| :-- | :-- | :-- |
| <img src="neurodrive/dist/mark.svg" width="24" alt=""> **[NeuroDrive](https://neurodrive.heroicridge65.chatgpt.site/)** | 자동차 100대의 신경망을 진화시키고 직접 만든 트랙에서 완주율을 비교합니다. | [시뮬레이터](neurodrive/) · [실험 노트](neurodrive/experiment/) |
| <img src="liars-room/dist/mark.svg" width="22" alt=""> **[범인은 거짓말을 한다](https://liars-room.heroicridge65.chatgpt.site/)** | 다섯 용의자에게 한국어로 질문하고 진술과 증거를 대조해 범인과 동기를 추리합니다. | [게임과 질문 분류기](liars-room/) |
| <img src="ondo-map/dist/logo.svg" width="24" alt=""> **[온도지도](https://ondo-map-kr.heroicridge65.chatgpt.site/)** | 전국 95개 지점의 기온과 체감온도를 색으로 비교합니다. 원하는 지역을 확대해 시간별 예보를 확인하세요. | [지도와 자료 출처](ondo-map/) |

## 추천 실험

**돌연변이율을 높이면 완주하는 차가 많아질까요?** NeuroDrive의 루키 서킷에서 **실험 기록 → 돌연변이율 비교 → 비교 실험 시작**을 선택하세요. 같은 초기 조건에서 돌연변이율을 바꿔 첫 완주 시점과 25세대의 완주 차량 수를 따로 비교할 수 있습니다.

[실험 기록 375행](neurodrive/experiment/history.csv) · [조건별 요약](neurodrive/experiment/summary.csv) · [실험 재현 코드](neurodrive/experiment/run.cjs)

## 로컬에서 실행하기

저장소를 내려받고 최상위 폴더에서 Python 3로 다음 명령을 실행합니다. 별도 빌드나 API 키는 필요 없습니다.

```sh
python -m http.server 8080 --bind 127.0.0.1
```

[작품 모음](http://127.0.0.1:8080/)에서 한 작품을 선택합니다. 각 작품은 해당 폴더의 `dist`만으로 독립 실행할 수 있습니다. 온도지도의 최신 기상 자료 조회에는 인터넷 연결이 필요합니다. 게임 진행 상황과 실험 기록은 브라우저와 사이트 주소별로 따로 저장됩니다.

## 자료와 글꼴

지도 경계와 날씨 데이터의 출처는 [온도지도 안내](ondo-map/README.md)에 있습니다. 각 작품은 Pretendard를 바탕으로 필요한 글자만 추린 글꼴을 사용합니다. 각 `dist` 폴더에 글꼴 이용 조건을 포함했습니다.
