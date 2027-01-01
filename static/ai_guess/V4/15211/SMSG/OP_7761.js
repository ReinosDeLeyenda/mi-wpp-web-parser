window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_7761", {
  opcode: "OP_7761",
  guessedName: "SMSG_PET_SLOT_UPDATED",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["PetNumberA", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["PetSlotA", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["PetNumberB", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["PetSlotB", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_PET_SLOT_UPDATED [7761 / 0x1E51] (V4 / Build 15211 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
