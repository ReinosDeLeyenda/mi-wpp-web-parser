window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_14842", {
  opcode: "OP_14842",
  guessedName: "CMSG_MOVE_TELEPORT_ACK",
  parse(bytes) {
    if (bytes.length < 17) return null;
    const { readGuid128, readU32 } = window.WPP_AI_GUESS.helpers;
    const unit = readGuid128(bytes, 0);
    return {
      title: "CMSG_MOVE_TELEPORT_ACK [14842 / 0x39FA] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Player GUID", unit ? unit.formatted : "Unknown"], ["Counter", `${readU32(bytes, 9)}`]]
    };
  }
});