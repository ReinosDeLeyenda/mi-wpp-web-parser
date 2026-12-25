window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_961", {
  opcode: "OP_961",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["Sync Counter", `${readU32(bytes, 0)}`], ["Client Ticks", `${readU32(bytes, 4)}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_TIME_SYNC_RESPONSE [961 / 0x03C1] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});