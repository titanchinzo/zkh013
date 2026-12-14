// Сайтад зөвхөн: компьютерийн аппаас нээгдсэнийг (window.zkhDesktop — хувилбар, систем) мэдэх, мэдэгдэл дарсан,
// улаан дохио ирсэн тухай мессеж авах (lib/desktop-client.ts onAppMessage). Node, файлын систем сайтад нээгдэхгүй.
"use strict";

const { contextBridge, ipcRenderer } = require("electron");

const arg = process.argv.find((a) => a.startsWith("--zkh-version="));

contextBridge.exposeInMainWorld("zkhDesktop", {
  version: arg ? arg.slice("--zkh-version=".length) : "",
  platform: process.platform,
});

ipcRenderer.on("page-message", (_event, data) => {
  window.postMessage({ zkhDesktop: data }, window.location.origin);
});
