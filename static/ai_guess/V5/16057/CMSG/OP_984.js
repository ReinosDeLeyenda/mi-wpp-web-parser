window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_984", {
  opcode: "OP_984",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  return [["Payload Size", `${bytes.length} bytes`]];
})();
    if (!fields) return null;
    return { title: "CMSG_CHAT_ADDON_MESSAGE [984 / 0x03D8] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});