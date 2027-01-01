window.WPP_AI_GUESS.register("V5", "16309", "SMSG", "OP_1976", {
  opcode: "OP_1976",
  guessedName: "SMSG_RESPOND_INSPECT_ACHIEVEMENTS",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const pg_8 = readPackedGuid(bytes, off); if (!pg_8) return null;
    fields.push(["Player GUID", pg_9.formatted]); off = pg_9.offset;
    return {
      title: "SMSG_RESPOND_INSPECT_ACHIEVEMENTS [1976 / 0x07B8] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
