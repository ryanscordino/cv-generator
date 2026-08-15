declare module "virtual:cv-content" {
  import type { CvData } from "../lib/parse-cv";
  const cv: CvData;
  export default cv;
}
