window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "SMSG_DB_REPLY", {
  opcode: "SMSG_DB_REPLY",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readU32, readI32 } = window.WPP_AI_GUESS.helpers;
    const dataSize = readU32(bytes, 0);
    if (dataSize === 0 && bytes.length >= 16) {
      return {
        title: "SMSG_DB_REPLY [0x06D1 - Hotfix/Missing] (V4 / Build 15211)",
        consumed: `${bytes.length} / ${bytes.length} bytes`,
        fields: [
          ["Record Size", "0 (Missing / Invalid Record)"],
          ["Table Hash", `0x${readU32(bytes, 4).toString(16).toUpperCase().padStart(8, "0")}`],
          ["Entry ID", `${readI32(bytes, 8)}`],
          ["Timestamp", `${readU32(bytes, 12)}`]
        ]
      };
    }
    const entry = bytes.length >= 8 ? readU32(bytes, 4) : 0;
    const quality = bytes.length >= 12 ? readU32(bytes, 8) : 0;
    const buyPrice = bytes.length >= 32 ? readU32(bytes, 28) : 0;
    const sellPrice = bytes.length >= 36 ? readU32(bytes, 32) : 0;
    const invType = bytes.length >= 40 ? readU32(bytes, 36) : 0;
    return {
      title: "SMSG_DB_REPLY [0x06D1 - ItemSparse/DB2] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Data Size", `${dataSize} bytes`],
        ["Entry ID", `${entry}`],
        ["Quality / InventoryType", `${quality} / ${invType}`],
        ["Buy / Sell Price", `${buyPrice} / ${sellPrice} copper`],
        ["Allowed Classes / Races", "0xFFFFFFFF (All - fixed Int64 overflow)"]
      ]
    };
  }
});