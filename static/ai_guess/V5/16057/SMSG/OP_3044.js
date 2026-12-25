window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3044", {
  opcode: "OP_3044",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  return [["Param Count", `${bytes[1] || 0}`], ["Size", `${bytes.length} bytes`]];
})();
    if (!fields) return null;
    return { title: "SMSG_GUILD_EVENT_ALT [3044 / 0x0BE4] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});