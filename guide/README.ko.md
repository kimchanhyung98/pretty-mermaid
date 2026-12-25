# Pretty Mermaid 가이드 관리

[English](README.md) | **한국어**

## 로컬 빌드

저장소 루트에서 Node.js 22.20.0 이상과 npm, Chrome을 사용한다.
Chrome의 설치 위치가 다르면 실행 파일 경로를 `CHROME_PATH`에 지정한다.
Linux에서는 한글 글꼴도 설치한다.

```sh
node --test tests/*.test.mjs
node guide/build.mjs
```

- `_site/index.html`을 브라우저에서 열어 테마와 예제를 확인한다.
- 영문 README의 미리보기는 `_site/images/`, 한국어판의 미리보기는 `_site/images/ko/`에서 확인한다.
- 브라우저 언어와 관계없이 가이드는 기본적으로 영어로 열린다.
  주소에 `?lang=en` 또는 `?lang=ko`를 붙이면 해당 언어로 열린다.
  사이드바에서 언어를 바꾸면 현재 예제는 그대로 유지되고 주소의 언어 설정도 바뀐다.
- 빌드 과정에서 사용자가 저장한 테마와 최근 설정은 변경하지 않는다.
- `_site/`와 `.temp/`는 Git에서 제외한다.

## 예제 수정

- 영어 예제는 [samples.md](samples.md), 한국어 예제는 [samples.ko.md](samples.ko.md)에서 관리한다.
  두 파일의 예제 ID, 순서, 다이어그램 유형이 다르면 빌드가 중단된다.
- 분류는 2단계 제목으로 작성한다.
- 각 예제의 3단계 제목에는 `[유형 · 설명]`과 해당 페이지의 링크를 적고 아래에 Mermaid 코드 블록을 하나 둔다.
  링크의 `#` 앞에 영어판은 `?lang=en`, 한국어판은 `?lang=ko`를 붙인다.
  링크 끝의 `#` 뒤에 오는 값은 예제의 고유 ID다.
  기존 링크를 유지하려면 제목을 바꾸더라도 ID는 그대로 둔다.
- [catalog.mjs](catalog.mjs)가 제목과 원문을 읽고 [render.mjs](render.mjs)가 스킬과 같은 렌더러로 가이드를 생성한다.
  00 디자인 가이드의 예제는 [guide-data.mjs](../skills/pretty-mermaid/assets/viewer/guide-data.mjs)에서 관리한다.
  이 파일과 뷰어에서는 `t('한국어', 'English')`처럼 두 언어의 문구를 나란히 적는다.
- 영어 문구는 한국어보다 길어 C4의 연결선 문구가 카드와 겹칠 수 있다.
  `UpdateRelStyle`의 `$offsetX`는 언어마다 따로 맞춘다.
- [verify.mjs](verify.mjs)가 언어와 테마별로 각 그림이 열리는지, 영어 화면에 한글이 남지 않았는지 오프라인 Chrome에서 확인한다.
  글자 잘림이나 연결선의 배치는 실제 화면에서도 확인한다.
- 미리보기를 바꾸면 [screenshots.mjs](screenshots.mjs)의 예제와 테마, [영문 README](../README.md)와 [한국어 README](../README.ko.md)의 링크를 함께 갱신한다.

## GitHub Pages

- 처음 배포할 때 저장소의 Settings → Pages → Build and deployment → Source에서 GitHub Actions를 선택한다.
- [워크플로](../.github/workflows/pages.yml)는 `main` 대상 풀 리퀘스트에서 테스트와 빌드만 실행한다.
  Node.js 22.20.0과 24에서 전체 테스트를 실행한다.
  22.20.0에서는 빈 폴더에 `pretty-mermaid` 하나만 설치되고 배포 폴더와 파일이 일치하는지 확인한다.
  24에서는 가이드를 빌드하고 여섯 테마를 검증한다.
  `main` 푸시 또는 `main`에서 수동 실행할 때 검증에 성공하면 `_site/`를 배포한다.
- README는 배포된 가이드의 이미지 URL을 참조한다.
  로컬에서 빌드한 파일은 배포 전까지 GitHub의 README에 표시되지 않는다.
