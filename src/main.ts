import { mount } from "svelte";
import App from "./App.svelte";
import "./styles/base.css";
import "./styles/layout.css";
import "./styles/playground.css";
import "./styles/dropdown.css";
import "./styles/responsive.css";
import "./styles/standards.css";
import "./styles/i18n.css";

const root = document.getElementById("root");
if (root) mount(App, { target: root });
