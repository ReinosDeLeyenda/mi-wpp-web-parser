window.WPP_AI_GUESS.register("V4", "15354", "SMSG", "OP_10213", {
  opcode: "OP_10213",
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
      title: "SMSG_PLAYER_VEHICLE_DATA [10213 / 0x27E5] (V4 / Build 15354 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
