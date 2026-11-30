import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import App from "./App";
import AppStoreProvider from "./store/AppStoreProvider";

import "./index.css";

// Safeguard against Google Translate / browser extensions modifying DOM nodes
// which causes React's insertBefore / removeChild to fail during route transitions
if (typeof Node === "function" && Node.prototype) {
  const originalInsertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function (newNode, referenceNode) {
    if (referenceNode && referenceNode.parentNode !== this) {
      return this.appendChild(newNode);
    }
    return originalInsertBefore.apply(this, arguments);
  };

  const originalRemoveChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function (child) {
    if (child && child.parentNode !== this) {
      return child;
    }
    return originalRemoveChild.apply(this, arguments);
  };
}

createRoot(document.getElementById("root")).render(
  <AppStoreProvider>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </AppStoreProvider>
);