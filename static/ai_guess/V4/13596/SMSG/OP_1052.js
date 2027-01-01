window.WPP_AI_GUESS.register("V4", "13596", "SMSG", "OP_1052", {
  opcode: "OP_1052",
  guessedName: "SMSG_RESPOND_INSPECT_ACHIEVEMENTS",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const pg_8 = readPackedGuid(bytes, off); if (!pg_8) return null;
    fields.push(["Player GUID", pg_9.formatted]); off = pg_9.offset;
    return {
      title: "SMSG_RESPOND_INSPECT_ACHIEVEMENTS [1052 / 0x041C] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
