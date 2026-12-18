# 대한민국 온도지도

[온도지도 열기](https://ondo-map-kr.heroicridge65.chatgpt.site/)

지역 이름으로 검색하거나 지도를 직접 눌러 기온·체감온도·습도·바람과 시간별 예보를 확인합니다. 마우스 휠 또는 두 손가락으로 확대·축소합니다.

## 색이 만들어지는 과정

1. [forecast.js](dist/forecast.js)가 Open-Meteo에서 전국 95개 지점의 기상 모델 추정값을 가져옵니다. 한국 시간 기준으로 15분마다 새 값을 확인합니다.
2. [map.js](dist/map.js)가 가까운 지점의 값에 더 큰 가중치를 주어 지도 색을 계산합니다. 범례는 전국 기온 분포에 맞춰 달라집니다.
3. [app.js](dist/app.js)가 선택한 지역의 예보를 표시합니다. 시군구의 대표 좌표를 별도로 조회하므로 주변 색과 숫자가 다를 수 있습니다.

표시값은 관측소 실측값과 차이가 날 수 있습니다. 내 위치 기능을 쓰면 브라우저에서 가까운 지역을 찾습니다. 위치 권한 없이도 지역 검색과 지도 탐색이 가능합니다.

## 출처

- 기상 모델 자료는 [Open-Meteo](https://open-meteo.com/)가 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)으로 제공하며 색상과 예보 그래프로 가공했습니다. 주요 지점 좌표는 [기상청 관측 지점 정보](https://minwon.kma.go.kr/main/obvStn.do) 등을 참고했습니다.
- 본 데이터는 [통계청 통계지리정보서비스](https://sgis.kostat.go.kr)에서 공공누리 제1유형으로 개방한 행정동 경계를 가공한 것이며(가공 [vuski/admdongkor](https://github.com/vuski/admdongkor)), CC BY 4.0으로 배포됩니다. 경계를 병합하고 단순화했습니다. [경계 이용 조건](dist/data-license.txt)
- 주변국 경계는 [Natural Earth](https://www.naturalearthdata.com/), 지형 음영은 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)를 사용했습니다. Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration. Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey.
- [Pretendard 기반 부분 글꼴 이용 조건](dist/font-license.txt)

## 테스트

이 폴더에서 `node tests/gestures.cjs`로 확대·축소와 이동 시 중심 좌표가 유지되는지 확인합니다.
