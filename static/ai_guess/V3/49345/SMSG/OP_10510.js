window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_10510", {
  opcode: "OP_10510",
  parse(bytes) {
    if (bytes.length < 12) return null;
    const { readU32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readGuid128(bytes, 0);
    if (!g || g.offset + 8 > bytes.length) return null;
    const menuId = readU32(bytes, g.offset);
    const textId = readU32(bytes, g.offset + 4);
    const rawStr = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(g.offset + 8));
    const txt = (rawStr.match(/[A-Za-z0-9$,.'?! -]{4,}/g) || []).join(" ");
    const fields = [
      ["Gossip Source GUID", g.formatted],
      ["Menu ID / Text ID", `Menu: ${menuId} | TextID: ${textId}`]
    ];
    if (txt) fields.push(["Gossip Text", txt]);
    return {
      title: "SMSG_GOSSIP_MESSAGE [10510 / 0x290E] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields
    };
  }
});