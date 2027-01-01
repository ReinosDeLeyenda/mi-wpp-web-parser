window.WPP_AI_GUESS.register("V4", "13329", "CMSG", "OP_713", {
  opcode: "OP_713",
  guessedName: "CMSG_MOVE_SPLINE_DONE",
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
      title: "CMSG_MOVE_SPLINE_DONE [713 / 0x02C9] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
