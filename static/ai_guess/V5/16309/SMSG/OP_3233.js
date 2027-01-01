window.WPP_AI_GUESS.register("V5", "16309", "SMSG", "OP_3233", {
  opcode: "OP_3233",
  guessedName: "SMSG_PLAYER_VEHICLE_DATA",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const pg_8 = readPackedGuid(bytes, off); if (!pg_8) return null;
    fields.push(["GUID", pg_9.formatted]); off = pg_9.offset;
    if (off + 4 > bytes.length) return null;
    fields.push(["Vehicle Id", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_PLAYER_VEHICLE_DATA [3233 / 0x0CA1] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
