const canvas = new fabric.Canvas('editor-canvas');

const tShirtImageUrl = 'https://upload.wikimedia.org/wikipedia/commons/c/c6/T-shirt_(White).svg';

// Cargar la imagen de la camiseta y establecerla como fondo
fabric.loadSVGFromURL(tShirtImageUrl, (objects, options) => {
  const tShirt = fabric.util.groupSVGElements(objects, options);

  // Escalar la imagen para que se ajuste al lienzo
  const scaleFactor = Math.min(canvas.width / tShirt.width, canvas.height / tShirt.height);
  tShirt.scale(scaleFactor);

  // Centrar la imagen en el lienzo
  tShirt.set({
    left: (canvas.width - tShirt.getScaledWidth()) / 2,
    top: (canvas.height - tShirt.getScaledHeight()) / 2,
    // Evitar que la camiseta sea seleccionable o movible
    selectable: false,
    evented: false,
  });

  canvas.setBackgroundImage(tShirt, canvas.renderAll.bind(canvas));
});

// Definir el área de impresión
const printableArea = new fabric.Rect({
  left: 150,
  top: 150,
  width: 200,
  height: 300,
  fill: 'rgba(0, 0, 255, 0.3)', // Azul semi-transparente
  selectable: false,
  evented: false,
});

canvas.add(printableArea);

// Manejar la carga de imágenes
const imageUploader = document.getElementById('image-uploader');
imageUploader.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (f) => {
    const data = f.target.result;
    fabric.Image.fromURL(data, (img) => {
      // Escalar la imagen para que quepa en el área de impresión
      const scaleFactor = Math.min(printableArea.width / img.width, printableArea.height / img.height);
      img.scale(scaleFactor * 0.8); // Un poco más pequeña para que no ocupe todo

      // Centrar la imagen en el área de impresión
      img.set({
        left: printableArea.left + (printableArea.width - img.getScaledWidth()) / 2,
        top: printableArea.top + (printableArea.height - img.getScaledHeight()) / 2,
      });

      canvas.add(img);
      canvas.setActiveObject(img);
    });
  };
  reader.readAsDataURL(file);
});

// Limitar el movimiento y escalado al área de impresión
canvas.on('object:modified', (options) => {
  const obj = options.target;
  obj.setCoords();

  const boundingRect = obj.getBoundingRect();
  const printableLeft = printableArea.left;
  const printableTop = printableArea.top;
  const printableRight = printableLeft + printableArea.width;
  const printableBottom = printableTop + printableArea.height;

  // Primero, restringir la escala para que no sea más grande que el área de impresión
  const maxScaleX = printableArea.width / obj.width;
  const maxScaleY = printableArea.height / obj.height;

  if (obj.scaleX > maxScaleX) {
    obj.set('scaleX', maxScaleX);
  }
  if (obj.scaleY > maxScaleY) {
    obj.set('scaleY', maxScaleY);
  }

  // Volver a calcular los límites después de ajustar la escala
  obj.setCoords();
  const adjustedBoundRect = obj.getBoundingRect();

  // Luego, restringir la posición
  let newLeft = obj.left;
  let newTop = obj.top;

  if (adjustedBoundRect.left < printableLeft) {
    newLeft = printableLeft;
  }
  if (adjustedBoundRect.top < printableTop) {
    newTop = printableTop;
  }
  if (adjustedBoundRect.left + adjustedBoundRect.width > printableRight) {
    newLeft = printableRight - adjustedBoundRect.width;
  }
  if (adjustedBoundRect.top + adjustedBoundRect.height > printableBottom) {
    newTop = printableBottom - adjustedBoundRect.height;
  }

  obj.set({
    left: newLeft,
    top: newTop,
  });

  obj.setCoords();
  canvas.renderAll();
});

// Manejar la exportación a JPG
const exportButton = document.getElementById('export-button');
exportButton.addEventListener('click', () => {
  // Ocultar el área de impresión para que no aparezca en la exportación
  printableArea.set('visible', false);
  canvas.renderAll();

  // Crear la imagen JPG
  const dataURL = canvas.toDataURL({
    format: 'jpeg',
    quality: 0.9,
  });

  // Crear un enlace temporal para descargar la imagen
  const link = document.createElement('a');
  link.href = dataURL;
  link.download = 'diseño-camiseta.jpg';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Volver a mostrar el área de impresión
  printableArea.set('visible', true);
  canvas.renderAll();
});
