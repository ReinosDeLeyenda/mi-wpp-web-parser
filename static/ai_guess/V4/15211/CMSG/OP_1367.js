window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_1367", {
  opcode: "OP_1367",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["Mode", bytes.length >= 4 ? `${readU32(bytes, 0)}` : "0"]];
})();
    if (!fields) return null;
    return { title: "CMSG_TOGGLE_PVP [1367 / 0x0557] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});