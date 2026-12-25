window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_2129", {
  opcode: "OP_2129",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  return [["Flags", `0x${bytes[0].toString(16).toUpperCase()}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_TIME_SYNC_RESPONSE_V2 [2129 / 0x0851] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});