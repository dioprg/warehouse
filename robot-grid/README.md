# 산업용 2D Robot Grid / SVG 디자인 패키지

## 1. 실행 방법

ZIP 압축을 풀고 `index.html`을 Chrome 또는 Edge 등 최신 브라우저로 엽니다. HTML 안에 CSS 및 JavaScript를 모두 포함했으므로 별도 서버, 인터넷, npm 설치, 이미지 파일 의존성 없이 열 수 있습니다. 왼쪽은 기존 10×7 그리드와 5대 로봇의 상태 비교, 오른쪽은 한 대의 로봇을 움직여 보는 독립 테스트 영역입니다. **실제 로봇에 명령을 보내지 않습니다.**

- 배터리 슬라이더: 숫자는 테스트 UI에만 표시하고 로봇 내부는 도넛만 표시합니다.
- Carrier 적재 / 에러 체크: 도형 표시를 즉시 변경합니다.
- 상태 표시: 대기, 주행 LED, 이적재 LED를 비교합니다.
- 90° 회전: 시계 또는 반시계 방향. 반복 회전 가능합니다.
- 주행 예시: 한 칸 이동 후 복귀합니다.
- Carrier 이적재: 적재 중이면 하역, 미적재이면 픽업을 시연합니다. 모듈 전체 인출 → 그리퍼 파지/해제 → 복귀 순서입니다.
- 그림자 / LED 애니메이션: 위쪽 체크박스로 설정합니다.
- 현재 로봇 SVG 저장: 오른쪽 테스트 맵의 현재 상태를 독립 SVG로 내보냅니다.

## 2. 파일 구성

| 파일 | 내용 |
|---|---|
| `index.html` | 독립 실행 HTML 데모 (주석 포함) |
| `src/robot-map.js` | 실제 UI에 적용할 수 있는 순수 JS/SVG 렌더러, 한글 구조 주석 |
| `src/demo-template.html` | HTML 데모 템플릿. 코드 삽입 위치와 데모 조작부 주석 포함 |
| `build.js` | Node.js로 HTML과 SVG를 재생성하는 스크립트 (배포 HTML 실행에는 Node 불필요) |
| `svg/grid-map.svg` | 정적 그리드와 5대 로봇의 벡터 원본 |
| `svg/grid-map-animated.svg` | CSS LED 애니메이션이 포함된 벡터 원본 |
| `svg/robot-single.svg` | 2셀 단일 로봇 벡터 원본 |
| `svg/robot-states.svg` | Empty, Loaded, Low Battery, Error 비교 |
| `svg/robot-rotation.svg` | 0/90/180/270° 방향 비교 |
| `svg/robot-transfer.svg` | 인출 전, 인출, 파지, 적재 완료의 4개 상태 |
| `examples/` | 브라우저에서 동일한 SVG를 렌더링한 PNG 예시 6장 |

SVG 파일은 벡터 편집기에서도 도형을 수정할 수 있습니다. 다만 편집기에 따라 CSS 애니메이션, SVG 필터가 다르게 표시될 수 있습니다. SVG의 회전/이동은 정적 파일에서 자동 실행되지 않으며 HTML 데모에서 확인합니다. `grid-map-animated.svg`는 LED만 자동 점등합니다.

## 3. 확정 디자인과 시안 기본값

| 구분 | 적용값 |
|---|---|
| 시점 / 구조 | 90° Top View, 정사각형 셀, 로봇 기본 일직선 2셀 |
| 맵 외부 배경 | #DFE1E7 |
| 그리드 배경 / 선 | #DCE2E8 / #B2BDC9 |
| 주행부 외장 / 중앙 | #EDF0F4 / #354254 |
| 이적재부 외장 | #DCE2E9 |
| Carrier 외장 | #527EAE |
| 그림자 | #26394D, 8%, X/Y 오프셋 0, Gaussian blur 1.5 (기준 셀 54) |
| LED | #299EFF 계열, 주행부 코너 순차 점등 / 이적재부 ㄱ자 코너 동시 발광 |
| 배터리 | 숫자 없는 도넛, 잔량 비례 원호, 60% 이상 녹색 #2BB77B, 30~59% 노란색 #E6BB32, 30% 미만 빨간색 #EE4B53 |
| 에러 | 전체 외곽선 #DF3745, 도넛 중앙 빨간 삼각형 + 흰 느낌표 |
| ID | 화면 기준 로봇 전체 하단 중앙, 정방향 |
| 충전 접점 | 항상 이적재부의 반대편, 주행부 셀 내부 |

배터리 기준 60/30%, 기준 셀 54 SVG 단위, 10×7 예시 크기, Carrier 세부 외형, 이적재부 인출 1셀, 점등 주기 1.2/1.6초 및 동작 시간은 **시안 기본값**입니다. 실물 기구 치수 및 실제 동작 시간에 맞춰 수정할 수 있습니다. 에러가 발생하면 외곽선과 경고 아이콘을 표시하며 동작 LED는 숨깁니다. 별도 충전 중/통신 끊김 표시는 확정되지 않아 포함하지 않았습니다.

## 4. 시스템 연동 최소 예시

`src/robot-map.js`를 복사하고 다음처럼 SVG 컨테이너에 마운트합니다. DOM API를 사용하는 일반 스크립트로, 별도 프레임워크가 필요 없습니다. React/Vue 등의 경우 컨테이너 DOM이 준비된 후 mount하고 해제 시 destroy를 호출합니다.

```html
<svg id="robotMap" style="width:100%;height:auto" aria-label="로봇 맵"></svg>
<script src="src/robot-map.js"></script>
<script>
  const view = RobotMap.mount(document.getElementById('robotMap'), {
    cols: 20, rows: 12, cell: 54, margin: 20,
    high: 60, low: 30, shadow: true, animate: true,
    robots: [] // 빈 맵에서 시작. 생략 시 5대 예제 사용
  });
  view.update('R-001', {
    col: 5, row: 4, angle: 0, battery: 85,
    loaded: true, status: 'idle', error: false
  });
  // 실제 서버에서 수신한 상태 값만 그래픽에 반영하는 예시
  view.update('R-001', {battery: 28, error: true});
</script>
```

## 5. 좌표 / 데이터 계약

- `col`, `row`: 0부터 시작하며 주행부의 중심 셀을 의미합니다. x는 오른쪽, y는 아래로 증가합니다. 예시의 `col:1,row:1`은 두 번째 열, 두 번째 행입니다.
- `angle`: 0=오른쪽, 90=아래, 180=왼쪽, 270=위. 양수는 시계 방향. 각도 누적이 가능하며 360→450°로 연속 회전할 수 있습니다.
- `battery`: 0~100. 범위를 벗어나면 제한됩니다. 0에서는 잔량 원호를 숨깁니다.
- `loaded`: true면 이적재부에 Carrier 도형을 표시합니다.
- `status`: `idle`, `moving`, `transferring` 중 하나입니다.
- `error`: true면 전체 빨간 외곽선 및 도넛 중앙 경고. 배터리 원호는 유지합니다.
- `extension`: 0~1. 0=복귀, 1=전방 한 셀 인출. 시각화에 사용하는 정규화 값입니다.
- `grip`: 0=열림, 1=닫힘. `null`이면 loaded에 맞춰 결정합니다.
- `target`: 데모에서 인출 전방의 픽업 대상 Carrier를 보여주는 임시 플래그. 실제 시스템의 독립된 Carrier 좌표 관리는 포함하지 않습니다.

| 방향 | 이적재부 셀 (인출 전) | 충전부 방향 |
|---|---|---|
| 0° | col+1, row | 왼쪽 |
| 90° | col, row+1 | 위쪽 |
| 180° | col-1, row | 오른쪽 |
| 270° | col, row-1 | 아래쪽 |

그리드 좌표를 SVG 위치로 변환하는 식: `x = margin + (col + 0.5) * cell`, `y = margin + (row + 0.5) * cell`. 이적재부 상대 거리는 기준 `54 * (1 + extension)`, 실제 셀 크기로 그룹 전체를 스케일링합니다. 회전 중에는 실제 점유 영역이 인접 셀에 걸칠 수 있으나 충돌 검사/물리 모델은 구현하지 않았습니다.

## 6. API 사용법

| 함수 | 설명 |
|---|---|
| `view.update(id, patch)` | 로봇 생성 또는 부분 상태 갱신. 기존 상태를 유지하면서 전달한 속성만 변경 |
| `view.get(id)` | 현재 상태 객체 복사본 반환 |
| `view.remove(id)` | 로봇과 예약된 시각 애니메이션 제거 |
| `view.rotate(id, delta, ms)` | 주행부 중심 상대 각도 회전. 기본 90°, 350ms |
| `view.move(id, col, row, ms)` | 지정 좌표로 시각적 직선 보간. 기본 400ms |
| `view.transferDemo(id, ms)` | 픽업/하역 시연. 인출·복귀 각각 기본 500ms, 파지 220ms |
| `view.cancel(id)` | 진행 중인 보간 취소, 현재 상태 유지 |
| `view.setShadow(bool)` | 균일 그림자 표시 여부 |
| `view.setAnimation(bool)` | LED CSS 애니메이션 여부 (꺼도 상태등은 고정 표시) |
| `view.toSvg()` | 현재 맵을 독립 SVG 문자열로 반환 |
| `view.destroy()` | 애니메이션 취소 및 SVG 컨테이너 정리 |
| `RobotMap.renderSvg(robots, options)` | 브라우저 DOM 없이 정적 SVG 문자열 생성. Node.js에서도 사용 가능 |

```js
// 다음 코드는 디자인 시연일 뿐 실제 이동 명령이 아닙니다.
await view.rotate('R-001', 90, 350);
await view.move('R-001', 6, 4, 400);
await view.transferDemo('R-001', 850);
```

실제 관제 상태를 표시할 때는 서버의 실제 위치/방향/상태를 `update`로 반영하는 것을 권장합니다. 보간 중 수신된 상태를 즉시 적용해야 할 때는 먼저 `cancel`을 호출합니다. `move`와 `transferDemo`는 애니메이션 데모로만 사용해야 합니다. 좌표 범위, 경로, 장애물, 물리적 안전 인터록, 통신, 상태 동기화는 호출하는 시스템이 검증해야 합니다.

## 7. SVG 레이어 구조 (수정 가이드)

렌더러의 `robotTemplate()` 안에는 다음 레이어가 순서대로 들어 있습니다. 각 요소에 주석 및 `data-part` 속성을 붙였습니다.

1. `shadow`: 동일한 중심 블러의 주행부/이적재부/연결부 그림자. `shadow-rot`만 회전합니다.
2. `rot`: 주행부 중심에서 회전하는 그룹. 충전 접점, 연결부, 인출 레일, 이적재부와 Carrier가 들어 있습니다.
3. `transfer`: 이적재부 전체의 슬라이딩 그룹. 그리퍼와 적재 Carrier가 함께 이동합니다.
4. 주행부: 화면 축에 고정된 외장, 중앙 패널, 배터리 게이지, 순차 LED.
5. `error-rot`: 로봇의 전체 길이를 감싸는 외곽선. 회전하고 인출 길이에 따라 확장합니다.
6. 중앙 경고: 항상 화면 정방향의 삼각형과 느낌표.
7. `label`: ID는 로봇 하단 위치를 계산하지만 회전시키지 않습니다.

변경할 주요 부분:
- 색상: `COLORS`, `batteryColor()` 및 `robotTemplate()` 내 파트별 색상 값. 전역 팔레트는 그리드/외부 배경에 사용하며 로봇 세부 색상은 SVG 도형에 직접 지정했습니다.
- 셀 크기 / 행열 개수: mount 옵션 `cell`, `rows`, `cols`, `margin`.
- 배터리 임계값: mount 옵션 `high`, `low`.
- 그림자: `defs()` 필터와 `robotTemplate()`의 shadow 그룹 opacity.
- 점등: `defs()`의 `rm-led`, `rm-corner` CSS 키프레임.
- 모듈 길이/인출: `attributes()`의 d, ex와 관련 도형 치수. 기구 사양이 달라지면 함께 수정해야 합니다.
- 동작 시간: API에 전달하는 ms 또는 `demo-template.html`의 버튼 처리 코드.

수정 후 Node.js에서 `node build.js` 실행 시 `index.html`, `svg/*.svg`를 다시 생성합니다. PNG 이미지는 재생성된 SVG를 브라우저에서 렌더링하여 별도로 캡처할 수 있습니다.

## 8. 검증 및 제한

Chromium 렌더링 환경에서 HTML의 5대 맵/단일 로봇 생성, 90° 회전, Carrier 하역→픽업, 에러 표시, 그림자 전환을 확인했습니다. 모든 SVG 파일의 XML 파싱과 PNG 렌더링도 확인했습니다. 실제 제어 시스템, 로봇 하드웨어, 다른 브라우저/편집기의 호환성 검증은 포함하지 않습니다.
