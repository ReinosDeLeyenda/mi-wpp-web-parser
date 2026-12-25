window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_19725", {
  opcode: "OP_19725",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  return [["Empty Ping", "0 bytes"]];
})();
    if (!fields) return null;
    return { title: "CMSG_PING_EMPTY [19725 / 0x4D0D] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});