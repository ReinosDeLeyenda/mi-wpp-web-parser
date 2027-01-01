window.WPP_AI_GUESS.register("V4", "15595", "SMSG", "OP_5552", {
  opcode: "OP_5552",
  guessedName: "SMSG_RESPOND_INSPECT_ACHIEVEMENTS",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const pg_8 = readPackedGuid(bytes, off); if (!pg_8) return null;
    fields.push(["Player GUID", pg_9.formatted]); off = pg_9.offset;
    return {
      title: "SMSG_RESPOND_INSPECT_ACHIEVEMENTS [5552 / 0x15B0] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
