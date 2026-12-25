window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_222", {
  opcode: "OP_222",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const txt = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(2)).replace(/[^\x20-\x7E]+/g, " ").trim();
  return [["Addon Message", txt || "Empty"]];
})();
    if (!fields) return null;
    return { title: "CMSG_CHAT_ADDON_MESSAGE_GUILD [222 / 0x00DE] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});