<h1 align="center">
  <img src=".github/logo.svg" width="56" height="56" alt=""><br>
  Pretty Mermaid
</h1>

<p align="center"><a href="README.md" lang="en">English</a> | <strong>한국어</strong></p>

<p align="center">
  <strong><a href="https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko">예제 페이지 보기</a></strong> ·
  <a href="https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko#guide">디자인 가이드</a> ·
  <a href="guide/samples.ko.md">Mermaid 원문</a>
</p>

Pretty Mermaid는 마크다운 문서에 테마를 적용한 Mermaid 다이어그램을 넣어 주는 [에이전트 스킬](https://agentskills.io/)입니다.

[![다크 테마로 본 단계적 배포의 두 가지 결과](https://kimchanhyung98.github.io/pretty-mermaid/images/ko/preview.webp)](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko&theme=dark#rollout)

## 설치

Node.js 22.20.0 이상, npm, Chrome이 필요합니다.
프로젝트 폴더에서 다음 명령을 실행하고 에이전트를 선택하세요.

```sh
npx skills add kimchanhyung98/pretty-mermaid
```

## 사용 예시

에이전트에게 한국어나 영어로 요청하세요.

> `README.md`에 로그인 과정을 머메이드로 그려 줘.

에이전트가 테마를 적용한 PNG를 문서에 삽입하고 이미지와 같은 폴더에 편집용 Mermaid 원문(`.mmd`)을 저장합니다.

## 여섯 가지 테마

[![기본, 익스플로러, 라인워크 테마의 어두운 버전과 밝은 버전으로 비교한 같은 노드](https://kimchanhyung98.github.io/pretty-mermaid/images/ko/themes.webp)](https://kimchanhyung98.github.io/pretty-mermaid/?lang=ko&theme=dark#rollout)

예제 페이지에서 테마를 비교하고 원하는 테마 이름을 요청에 덧붙이세요.
자세한 옵션은 [설정 지침](skills/pretty-mermaid/references/settings.md)과 [렌더링 지침](skills/pretty-mermaid/references/rendering.md)을 참고하세요.
