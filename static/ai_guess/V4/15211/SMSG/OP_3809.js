window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3809", {
  opcode: "OP_3809",
  guessedName: "SMSG_MOVE_UPDATE_COLLISION_HEIGHT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Height", ${readF32(bytes, off).toFixed(4)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Scale", ${readF32(bytes, off).toFixed(4)}]); off += 4;
    return {
      title: "SMSG_MOVE_UPDATE_COLLISION_HEIGHT [3809 / 0x0EE1] (V4 / Build 15211 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
