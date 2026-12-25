window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_1259", {
  opcode: "OP_1259",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["Data Type", `${readU32(bytes, 0)}`], ["Timestamp / Mask", `${readU32(bytes, 4)}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_REQUEST_ACCOUNT_DATA [1259 / 0x04EB] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});