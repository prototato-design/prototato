// Types for the Vite plugin's virtual modules. Reference from the prototype:
//   /// <reference types="@prototato/runtime/client" />
declare module "virtual:kit/kit" {
  import type { KitData } from "@prototato/runtime";
  const kit: KitData;
  export default kit;
}

declare module "virtual:kit/tokens.css" {}
