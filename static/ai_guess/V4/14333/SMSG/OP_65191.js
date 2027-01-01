window.WPP_AI_GUESS.register("V4", "14333", "SMSG", "OP_65191", {
  opcode: "OP_65191",
  guessedName: "SMSG_CANCEL_AUTO_REPEAT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const pg_8 = readPackedGuid(bytes, off); if (!pg_8) return null;
    fields.push(["Target GUID", pg_9.formatted]); off = pg_9.offset;
    return {
      title: "SMSG_CANCEL_AUTO_REPEAT [65191 / 0xFEA7] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
