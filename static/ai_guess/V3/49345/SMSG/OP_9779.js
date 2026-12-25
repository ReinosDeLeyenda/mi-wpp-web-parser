window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_9779", {
  opcode: "OP_9779",
  parse(bytes) {
    if (bytes.length < 25) return null;
    const { readGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readGuid128(bytes, 0);
    const rawStr = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(16, 48));
    const specName = (rawStr.match(/[A-Za-z0-9_]{3,}/) || ["Unknown"])[0];
    return {
      title: "SMSG_TALENTS_INFO [9779 / 0x2633] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Player GUID", g ? g.formatted : "Unknown"],
        ["Spec / Preset Name", specName]
      ]
    };
  }
});