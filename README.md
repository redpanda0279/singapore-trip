# 싱가포르 연수 여행 페이지

2027년 1월 4일~8일 여행 일정 페이지. 비행기 티켓처럼 생겼다.

친구들한테 보내는 주소: https://redpanda0279.github.io/singapore-trip/

`main`에 올리면 몇 분 뒤 이 주소도 바뀐다.

## 파일

| 파일 | 내용 |
| --- | --- |
| `index.html` | 페이지 틀 |
| `style.css` | 색, 글꼴, 티켓 모양, PC 화면 |
| `data.js` | 일정, 장소, 가는 길, 할 일, 영어 표현, 조심할 것 |
| `app.js` | 화면 그리기, 지도, 고치기, 찜, 공유 링크 |
| `sw.js`, `app.webmanifest`, `icon.png` | 인터넷 없이 보기, 홈 화면 아이콘 |
| `p-*.webp`, `t-*.webp` | 사진과 작은 사진 |
| `map-*.webp` | 지도 배경 |

## 고칠 때

일정이나 식당은 `data.js`만 고치면 된다. 일정은 `BASE`, 장소는 `PLACES`, 할 일은 `TODO`에 있다.

## 내 컴퓨터에서 열기

```
python3 -m http.server 8000
```

그다음 http://localhost:8000 을 연다. 이렇게 열면 고친 내용이 그 기기에만 저장된다.

## 출처

사진은 Wikimedia Commons의 공개 라이선스 사진이다. 사진마다 찍은 사람과 라이선스가 `data.js`의 `PHOTO`와 페이지의 준비 > 사진 출처에 있다. 지도 © OpenStreetMap 기여자. MRT 노선은 cheeaun/sgraildata, LTA.

지구 사진 NASA Blue Marble, 날씨 Open-Meteo (CC BY 4.0), 섬 모양 data.gov.sg, 숫자 글꼴 League Gothic (SIL OFL 1.1). 사진 출처는 준비 메뉴 맨 아래
