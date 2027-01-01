window.WPP_AI_GUESS.register("V4", "13329", "SMSG", "OP_46198", {
  opcode: "OP_46198",
  guessedName: "SMSG_PROPOSE_LEVEL_GRANT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const pg_8 = readPackedGuid(bytes, off); if (!pg_8) return null;
    fields.push(["GUID", pg_9.formatted]); off = pg_9.offset;
    return {
      title: "SMSG_PROPOSE_LEVEL_GRANT [46198 / 0xB476] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
