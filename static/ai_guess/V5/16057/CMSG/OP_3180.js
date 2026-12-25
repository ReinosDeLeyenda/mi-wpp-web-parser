window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_3180", {
  opcode: "OP_3180",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["Flags", bytes.length >= 4 ? `${readU32(bytes, 0)}` : "0"]];
})();
    if (!fields) return null;
    return { title: "CMSG_TOGGLE_PVP [3180 / 0x0C6C] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});