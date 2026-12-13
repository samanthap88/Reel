import {readFileSync} from "node:fs";
const css=readFileSync("app/style.css","utf8")
for(const selector of [".hero", ".tile", ".rail", ".titleControls", ".socialGrid", ".profileHead", "@media"]){
 if(!css.includes(selector))throw Error("Missing layout styles in app/style.css: "+selector)
}
