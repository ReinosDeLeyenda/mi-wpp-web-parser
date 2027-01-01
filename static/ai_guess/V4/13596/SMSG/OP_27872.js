window.WPP_AI_GUESS.register("V4", "13596", "SMSG", "OP_27872", {
  opcode: "OP_27872",
  guessedName: "SMSG_MOVE_SET_NORMAL_FALL",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const pg_8 = readPackedGuid(bytes, off); if (!pg_8) return null;
    fields.push(["Guid", pg_9.formatted]); off = pg_9.offset;
    if (off + 4 > bytes.length) return null;
    fields.push(["Movement Counter", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_MOVE_SET_NORMAL_FALL [27872 / 0x6CE0] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
