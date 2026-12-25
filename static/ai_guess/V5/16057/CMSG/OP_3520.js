window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_3520", {
  opcode: "OP_3520",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["State Byte", `${bytes[0]}`], ["Value", bytes.length >= 5 ? `${readU32(bytes, 1)}` : "0"]];
})();
    if (!fields) return null;
    return { title: "CMSG_KEEP_ALIVE [3520 / 0x0DC0] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});