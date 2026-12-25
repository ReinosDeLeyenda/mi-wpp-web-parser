window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_10735", {
  opcode: "OP_10735",
  parse(bytes) {
    const { readU16, readU32, readI32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const player = readPackedGuid128(bytes, 0);
    if (!player) return null;
    const nameBytes = bytes.slice(player.offset + 5);
    const pName = new TextDecoder("utf-8").decode(nameBytes).replace(/[^\x20-\x7E]/g, "").trim();
    return {
      title: "SMSG_QUERY_PLAYER_NAME_RESPONSE [10735 / 0x29EF] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Player GUID", player.formatted],
        ["Player Name", pName || "Unknown"]
      ]
    };
  }
});
