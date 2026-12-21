/* Фоновый поток: компьютер думает, не замораживая страницу */
importScripts('chess-core.js');
onmessage = e => {
  const { id, s, opts } = e.data;
  const r = ChessCore.think(s, opts);
  postMessage({ id, r });
};
