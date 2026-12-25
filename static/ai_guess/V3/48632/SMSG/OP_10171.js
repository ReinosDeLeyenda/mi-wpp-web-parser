window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10171", {
  opcode: "OP_10171",
  guessedName: "SMSG_INIT_WORLD_STATES",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const mapId = readU32(bytes, 0);
    const zoneId = readU32(bytes, 4);
    const stateId = readU32(bytes, 8);
    const val = readU32(bytes, 12);
    return {
      title: "SMSG_INIT_WORLD_STATES [10171 / 0x27BB] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Map ID", `${mapId}`],
        ["Zone / Area ID", `${zoneId}`],
        ["WorldState ID", `${stateId} (0x${stateId.toString(16).toUpperCase()})`],
        ["Value", `${val}`]
      ]
    };
  }
});