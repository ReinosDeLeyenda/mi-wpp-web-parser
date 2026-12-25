window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_10075", {
  opcode: "OP_10075",
  parse(bytes) {
    const { readU16, readU32, readI32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    if (bytes.length < 20) return null;
    const player = readPackedGuid128(bytes, bytes.length - 9);
    return {
      title: "SMSG_FACTION_OR_GUILD_DATA [10075 / 0x275B] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Primary Entry / ID", `${readU32(bytes, 8)}`],
        ["Target Player GUID", player ? player.formatted : "Unknown"]
      ]
    };
  }
});
