window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_11593", {
  opcode: "OP_11593",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  return [["Empty KeepAlive", "0 bytes"]];
})();
    if (!fields) return null;
    return { title: "CMSG_KEEP_ALIVE_EMPTY [11593 / 0x2D49] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});