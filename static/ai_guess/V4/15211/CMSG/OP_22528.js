window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_22528", {
  opcode: "OP_22528",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["Flags", bytes.length >= 4 ? `${readU32(bytes, 0)}` : "0"]];
})();
    if (!fields) return null;
    return { title: "CMSG_READY_FOR_ACCOUNT_DATA_TIMES [22528 / 0x5800] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});