window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2169", {
  opcode: "OP_2169",
  guessedName: "SMSG_PLAYER_VEHICLE_DATA",
  parse(bytes) {
    if (bytes.length < 12) return null;
    const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const vehicleId = readU32(bytes, 0);
    const guid = readFullGuid(bytes, 4);
    return {
      title: "SMSG_PLAYER_VEHICLE_DATA [2169 / 0x0879] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Vehicle ID", `${vehicleId}`],
        ["Player GUID", guid ? guid.formatted : "Unknown"]
      ]
    };
  }
});