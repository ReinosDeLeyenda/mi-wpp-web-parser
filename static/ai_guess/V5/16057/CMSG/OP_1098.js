window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_1098", {
  opcode: "OP_1098",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  return [["Flags", `0x${bytes[0].toString(16).toUpperCase()}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_REQUEST_INSPECT_ACHIEVEMENTS [1098 / 0x044A] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});