import { render } from "@solidjs/web";
import App from "./App";
import "./app.css";
import "./solid.css";
const root = document.getElementById("root");
if (root) render(() => <App />, root);
