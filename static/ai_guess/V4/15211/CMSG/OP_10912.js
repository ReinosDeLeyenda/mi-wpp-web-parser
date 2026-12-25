window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_10912", {
  opcode: "OP_10912",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["Flags", bytes.length >= 4 ? `0x${readU32(bytes, 0).toString(16).toUpperCase()}` : "0"]];
})();
    if (!fields) return null;
    return { title: "CMSG_SET_ACTIONBAR_TOGGLES [10912 / 0x2AA0] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});