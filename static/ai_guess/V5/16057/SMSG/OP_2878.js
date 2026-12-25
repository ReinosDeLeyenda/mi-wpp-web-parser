window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2878", {
  opcode: "OP_2878",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const names = new TextDecoder("utf-8", { fatal: false }).decode(bytes).match(/[A-Za-zÀ-ÿ]{3,16}/g) || [];
  return [["Payload Size", `${bytes.length} bytes`], ["Characters Found", Array.from(new Set(names)).slice(0, 12).join(", ") || "None"]];
})();
    if (!fields) return null;
    return { title: "SMSG_GUILD_ROSTER_UPDATE [2878 / 0x0B3E] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});